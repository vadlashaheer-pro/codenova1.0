import JSZip from 'jszip';
import {
  checkRateLimit,
  getQueryParam,
  isSafeRelativeFilePath,
  readJsonBody,
  recordError,
  requireMethod,
  sendJson,
  serverMetrics,
} from './http.mjs';

const JUDGE0_BASE_URL = (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/+$/, '');

function getJudge0Headers() {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (process.env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = process.env.JUDGE0_API_KEY;
  }
  if (process.env.JUDGE0_API_HOST) {
    headers['X-RapidAPI-Host'] = process.env.JUDGE0_API_HOST;
  }
  if (process.env.JUDGE0_AUTH_TOKEN) {
    headers['X-Auth-Token'] = process.env.JUDGE0_AUTH_TOKEN;
  }
  return headers;
}

function toBase64(value) {
  return Buffer.from(String(value || ''), 'utf-8').toString('base64');
}

function fromBase64(value) {
  if (!value) return '';
  try {
    return Buffer.from(value, 'base64').toString('utf-8');
  } catch {
    return value;
  }
}

async function fetchWithTimeout(url, options, timeoutMs = 15_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

let cachedLanguages = null;

export async function fetchJudge0Languages(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedLanguages && now - cachedLanguages.fetchedAt < 10 * 60_000) {
    return {
      languages: cachedLanguages.languages,
      latencyMs: cachedLanguages.latencyMs,
      online: true,
    };
  }

  const start = Date.now();
  try {
    const response = await fetchWithTimeout(
      `${JUDGE0_BASE_URL}/languages`,
      { method: 'GET', headers: getJudge0Headers() },
      8_000
    );
    const latencyMs = Date.now() - start;
    if (!response.ok) {
      throw new Error(`Judge0 returned HTTP ${response.status}`);
    }
    const languages = await response.json();
    if (!Array.isArray(languages)) {
      throw new Error('Unexpected response format from Judge0 /languages');
    }
    cachedLanguages = { fetchedAt: now, languages, latencyMs };
    return { languages, latencyMs, online: true };
  } catch (err) {
    const latencyMs = Date.now() - start;
    return {
      languages: cachedLanguages?.languages || [],
      latencyMs,
      online: false,
      error: err?.message || 'Unable to reach Judge0 execution engine',
    };
  }
}

export function parseDiagnostics(compileOutput, stderr) {
  const combined = `${compileOutput || ''}\n${stderr || ''}`.trim();
  if (!combined) return [];

  const diagnostics = [];
  const lines = combined.split('\n');

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // GCC / Clang / Rust / Go / TypeScript / Java style: file.ext:12:5: error: message
    const colonMatch = trimmed.match(
      /^(?:[^\s:]+):(\d+)(?::(\d+))?:\s*(error|warning|fatal error|note)?\s*:?\s*(.+)$/i
    );
    if (colonMatch) {
      const lineNum = Number(colonMatch[1]);
      const colNum = Number(colonMatch[2] || 1);
      const sev = (colonMatch[3] || 'error').toLowerCase().includes('warn') ? 'warning' : 'error';
      if (lineNum > 0 && lineNum < 100000) {
        diagnostics.push({ line: lineNum, column: colNum, message: colonMatch[4].trim(), severity: sev });
        continue;
      }
    }

    // Python traceback style: File "main.py", line 14
    const pyMatch = trimmed.match(/File\s+"[^"]+",\s+line\s+(\d+)/i);
    if (pyMatch) {
      const lineNum = Number(pyMatch[1]);
      if (lineNum > 0) {
        diagnostics.push({ line: lineNum, column: 1, message: trimmed, severity: 'error' });
        continue;
      }
    }

    // Node.js / JS syntax error style: main.js:8
    const jsMatch = trimmed.match(/\.(?:js|mjs|cjs|ts):(\d+)(?::(\d+))?/i);
    if (jsMatch) {
      const lineNum = Number(jsMatch[1]);
      const colNum = Number(jsMatch[2] || 1);
      if (lineNum > 0) {
        diagnostics.push({ line: lineNum, column: colNum, message: trimmed, severity: 'error' });
      }
    }
  }

  return diagnostics.slice(0, 20);
}

function shellQuote(arg) {
  return `'${String(arg).replace(/'/g, "'\\''")}'`;
}

async function buildMultiFileZipBase64(files, entryFile, languageKey) {
  const safeFiles = files.filter((f) => isSafeRelativeFilePath(f.path));
  if (safeFiles.length === 0) return null;

  const entry = isSafeRelativeFilePath(entryFile) ? entryFile : safeFiles[0].path;
  const quotedEntry = shellQuote(entry);

  let compileScript = '';
  let runScript = '';

  switch (languageKey) {
    case 'python':
      runScript = `#!/bin/bash\npython3 ${quotedEntry}\n`;
      break;
    case 'javascript':
      runScript = `#!/bin/bash\nnode ${quotedEntry}\n`;
      break;
    case 'c': {
      const cFiles = safeFiles.filter((f) => f.path.endsWith('.c')).map((f) => shellQuote(f.path));
      if (cFiles.length === 0) return null;
      compileScript = `#!/bin/bash\ngcc -O2 ${cFiles.join(' ')} -o a.out -lm\n`;
      runScript = `#!/bin/bash\n./a.out\n`;
      break;
    }
    case 'cpp': {
      const cppFiles = safeFiles
        .filter((f) => /\.(cpp|cc|cxx)$/.test(f.path))
        .map((f) => shellQuote(f.path));
      if (cppFiles.length === 0) return null;
      compileScript = `#!/bin/bash\ng++ -std=c++17 -O2 ${cppFiles.join(' ')} -o a.out\n`;
      runScript = `#!/bin/bash\n./a.out\n`;
      break;
    }
    case 'java': {
      const javaFiles = safeFiles.filter((f) => f.path.endsWith('.java')).map((f) => shellQuote(f.path));
      if (javaFiles.length === 0) return null;
      const mainClass = entry.replace(/\.java$/, '').replace(/\//g, '.');
      compileScript = `#!/bin/bash\njavac ${javaFiles.join(' ')}\n`;
      runScript = `#!/bin/bash\njava ${shellQuote(mainClass)}\n`;
      break;
    }
    case 'go':
      compileScript = `#!/bin/bash\ngo build -o a.out .\n`;
      runScript = `#!/bin/bash\n./a.out\n`;
      break;
    case 'php':
      runScript = `#!/bin/bash\nphp ${quotedEntry}\n`;
      break;
    case 'ruby':
      runScript = `#!/bin/bash\nruby ${quotedEntry}\n`;
      break;
    case 'bash':
    case 'shell':
      runScript = `#!/bin/bash\nbash ${quotedEntry}\n`;
      break;
    default:
      return null;
  }

  const zip = new JSZip();
  for (const file of safeFiles) {
    zip.file(file.path, file.content);
  }
  if (compileScript) {
    zip.file('compile', compileScript, { unixPermissions: '755' });
  }
  zip.file('run', runScript, { unixPermissions: '755' });

  const buffer = await zip.generateAsync({ type: 'nodebuffer', platform: 'UNIX' });
  return buffer.toString('base64');
}

const WANDBOX_COMPILER_MAP = {
  python: 'cpython-3.12.16',
  javascript: 'nodejs-20.17.0',
  typescript: 'typescript-5.6.2',
  c: 'gcc-head-c',
  cpp: 'gcc-head',
  java: 'openjdk-jdk-22+36',
  csharp: 'mono-6.12.0.199',
  go: 'go-1.27.4',
  rust: 'rust-1.100.0',
  ruby: 'ruby-4.0.2',
  php: 'php-8.3.12',
  lua: 'lua-5.4.7',
  perl: 'perl-5.44.0',
  haskell: 'ghc-9.10.1',
  elixir: 'elixir-1.17.3',
  erlang: 'erlang-27.1',
  ocaml: 'ocaml-5.2.0',
  pascal: 'fpc-3.2.2',
  scala: 'scala-3.5.1',
  groovy: 'groovy-4.0.23',
  swift: 'swift-6.0.1',
  sqlite: 'sqlite-3.46.1',
  sql: 'sqlite-3.46.1',
  bash: 'bash',
  shell: 'bash',
  r: 'r-4.4.1',
  julia: 'julia-1.10.5',
};

async function runOnWandbox(payload) {
  const langKey = (payload.languageKey || '').toLowerCase();
  const compiler = WANDBOX_COMPILER_MAP[langKey];
  if (!compiler) {
    throw new Error(
      `Primary Judge0 worker returned an error and no secondary sandbox runtime is mapped for "${langKey || payload.judge0LanguageId}". Configure JUDGE0_API_URL / JUDGE0_API_KEY in environment variables for dedicated execution.`
    );
  }

  const start = Date.now();
  const extraFiles = Array.isArray(payload.files)
    ? payload.files
        .filter((f) => isSafeRelativeFilePath(f.path) && f.path !== payload.entryFile)
        .slice(0, 20)
        .map((f) => ({ file: f.path, code: f.content }))
    : [];

  const body = {
    compiler,
    code: payload.sourceCode,
    stdin: typeof payload.stdin === 'string' ? payload.stdin.slice(0, 20000) : '',
  };
  if (extraFiles.length > 0) {
    body.codes = extraFiles;
  }

  const res = await fetchWithTimeout(
    'https://wandbox.org/api/compile.json',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    },
    22_000
  );
  const timeMs = Date.now() - start;

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Secondary sandbox rejected submission (HTTP ${res.status}): ${txt.slice(0, 180)}`);
  }

  const data = await res.json();
  const exitCode = data.status !== undefined ? Number(data.status) : null;
  const compileOutput = [data.compiler_output, data.compiler_error].filter(Boolean).join('\n').trim();
  const stdout = data.program_output || '';
  const stderr = data.program_error || '';
  const success = exitCode === 0 && !data.signal;

  let statusLabel = 'Accepted';
  let statusId = 3;
  if (!success) {
    if (compileOutput && !stdout && !stderr) {
      statusLabel = 'Compilation Error';
      statusId = 6;
    } else if (data.signal) {
      statusLabel = `Runtime Error (${data.signal})`;
      statusId = 11;
    } else {
      statusLabel = `Runtime Error (Exit ${exitCode ?? 'non-zero'})`;
      statusId = 11;
    }
  }

  return {
    token: `wbx_${Date.now().toString(36)}`,
    statusId,
    status: statusLabel,
    success,
    stdout,
    stderr,
    compileOutput,
    message: data.signal ? `Terminated by signal ${data.signal}` : '',
    timeMs,
    memoryKb: 0,
    exitCode: Number.isFinite(exitCode) ? exitCode : null,
    diagnostics: parseDiagnostics(compileOutput, stderr),
    multiFileUsed: extraFiles.length > 0,
  };
}

async function runOnJudge0(payload) {
  const stdinStr = typeof payload.stdin === 'string' ? payload.stdin.slice(0, 20000) : '';
  const cpuLimit = Math.min(Math.max(Number(payload.cpuTimeLimit) || 5, 1), 15);
  const memLimit = Math.min(Math.max(Number(payload.memoryLimit) || 128000, 16000), 512000);

  let bodyPayload;
  let multiFileUsed = false;

  if (Array.isArray(payload.files) && payload.files.length > 1 && payload.languageKey) {
    const zipBase64 = await buildMultiFileZipBase64(
      payload.files.slice(0, 25),
      payload.entryFile || payload.files[0].path,
      payload.languageKey
    );
    if (zipBase64) {
      multiFileUsed = true;
      bodyPayload = {
        language_id: 89, // Judge0 Multi-file program
        additional_files: zipBase64,
        stdin: toBase64(stdinStr),
        cpu_time_limit: cpuLimit,
        wall_time_limit: cpuLimit + 5,
        memory_limit: memLimit,
      };
    } else {
      bodyPayload = {
        language_id: payload.judge0LanguageId,
        source_code: toBase64(payload.sourceCode),
        stdin: toBase64(stdinStr),
        cpu_time_limit: cpuLimit,
        wall_time_limit: cpuLimit + 5,
        memory_limit: memLimit,
      };
    }
  } else {
    bodyPayload = {
      language_id: payload.judge0LanguageId,
      source_code: toBase64(payload.sourceCode),
      stdin: toBase64(stdinStr),
      cpu_time_limit: cpuLimit,
      wall_time_limit: cpuLimit + 5,
      memory_limit: memLimit,
    };
  }

  // Step 1: Asynchronous submission
  const submitRes = await fetchWithTimeout(
    `${JUDGE0_BASE_URL}/submissions?base64_encoded=true&wait=false`,
    {
      method: 'POST',
      headers: getJudge0Headers(),
      body: JSON.stringify(bodyPayload),
    },
    12_000
  );

  if (!submitRes.ok) {
    const errText = await submitRes.text().catch(() => '');
    throw new Error(`Execution service rejected submission (HTTP ${submitRes.status}): ${errText.slice(0, 200)}`);
  }

  const submitData = await submitRes.json();
  if (!submitData?.token) {
    throw new Error('Execution service did not return a submission token.');
  }

  const token = submitData.token;
  const fields = 'stdout,stderr,compile_output,message,status,time,memory,exit_code';

  // Step 2: Poll until terminal status (status.id > 2) or 22s timeout
  const deadline = Date.now() + 22_000;
  let pollDelay = 350;

  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, pollDelay));
    pollDelay = Math.min(pollDelay + 150, 1200);

    const pollRes = await fetchWithTimeout(
      `${JUDGE0_BASE_URL}/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=${fields}`,
      { method: 'GET', headers: getJudge0Headers() },
      10_000
    );

    if (!pollRes.ok) {
      throw new Error(`Failed to fetch execution result (HTTP ${pollRes.status}).`);
    }

    const data = await pollRes.json();
    const statusId = data.status?.id ?? 0;
    if (statusId === 1 || statusId === 2) {
      continue;
    }

    const stdout = fromBase64(data.stdout);
    const stderr = fromBase64(data.stderr);
    const compileOutput = fromBase64(data.compile_output);
    const message = fromBase64(data.message);
    const timeMs = data.time ? Math.round(parseFloat(data.time) * 1000) : 0;
    const memoryKb = typeof data.memory === 'number' ? data.memory : 0;

    return {
      token,
      statusId,
      status: data.status?.description || 'Completed',
      success: statusId === 3,
      stdout,
      stderr,
      compileOutput,
      message,
      timeMs,
      memoryKb,
      exitCode: typeof data.exit_code === 'number' ? data.exit_code : null,
      diagnostics: parseDiagnostics(compileOutput, stderr),
      multiFileUsed,
    };
  }

  return {
    token,
    statusId: 5,
    status: 'Polling Timeout',
    success: false,
    stdout: '',
    stderr: 'Execution exceeded the maximum wait window (22 seconds).',
    compileOutput: '',
    message: 'Timed out waiting for sandboxed worker.',
    timeMs: 22000,
    memoryKb: 0,
    exitCode: null,
    diagnostics: [],
    multiFileUsed,
  };
}

export async function executeWithSandbox(payload) {
  try {
    return await runOnJudge0(payload);
  } catch (judge0Err) {
    const msg = String(judge0Err?.message || '');
    const isTransientGatewayFailure =
      msg.includes('HTTP 502') ||
      msg.includes('HTTP 503') ||
      msg.includes('HTTP 504') ||
      msg.includes('HTTP 500') ||
      msg.includes('HTTP 429') ||
      msg.includes('fetch failed') ||
      msg.includes('aborted');

    if (
      isTransientGatewayFailure &&
      payload.languageKey &&
      WANDBOX_COMPILER_MAP[payload.languageKey.toLowerCase()]
    ) {
      return await runOnWandbox(payload);
    }
    throw judge0Err;
  }
}

export async function handleSystemStatus(req, res) {
  if (!requireMethod(req, res, ['GET'])) return;

  const judge0Status = await fetchJudge0Languages(false);
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );

  sendJson(res, 200, {
    service: 'CodeNova Backend API',
    runtime: process.env.VERCEL ? 'Vercel Serverless Functions' : 'Node.js Server',
    startedAt: serverMetrics.startedAt,
    uptimeSeconds: Math.floor(process.uptime()),
    executionEngine: {
      provider: 'Judge0 CE Sandboxed Engine (with Wandbox failover)',
      endpoint: JUDGE0_BASE_URL,
      online: judge0Status.online,
      latencyMs: judge0Status.latencyMs,
      liveLanguageCount: judge0Status.languages.length,
      authConfigured: Boolean(process.env.JUDGE0_API_KEY || process.env.JUDGE0_AUTH_TOKEN),
      error: judge0Status.error || null,
    },
    aiEngine: {
      provider: 'Nova AI (Gemini 4 Hydrogen)',
      configured: geminiConfigured,
    },
    quotas: {
      executionRateLimitPerMin: 30,
      aiRateLimitPerMin: 20,
      maxPayloadKb: 512,
      defaultCpuLimitSeconds: 5,
      defaultMemoryLimitMb: 128,
    },
    metrics: {
      totalExecutions: serverMetrics.totalExecutions,
      failedExecutions: serverMetrics.failedExecutions,
      totalAiRequests: serverMetrics.totalAiRequests,
      failedAiRequests: serverMetrics.failedAiRequests,
      rateLimitHits: serverMetrics.rateLimitHits,
      recentErrors: serverMetrics.recentErrors.slice(0, 15),
    },
  });
}

export async function handleExecutionLanguages(req, res) {
  if (!requireMethod(req, res, ['GET'])) return;

  const forceRefresh = getQueryParam(req, 'refresh') === 'true';
  const result = await fetchJudge0Languages(forceRefresh);
  sendJson(res, 200, result);
}

export async function handleExecute(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const allowed = checkRateLimit(req, res, {
    maxRequests: 30,
    bucketPrefix: 'exec',
    windowMs: 60_000,
  });
  if (!allowed) return;

  let body;
  try {
    body = await readJsonBody(req, 512 * 1024);
  } catch (err) {
    sendJson(res, err?.statusCode || 400, { error: err?.message || 'Invalid JSON payload.' });
    return;
  }

  const { judge0LanguageId, languageKey, sourceCode, stdin, files, entryFile, cpuTimeLimit, memoryLimit } =
    body || {};

  if (typeof judge0LanguageId !== 'number' || !Number.isInteger(judge0LanguageId) || judge0LanguageId <= 0) {
    sendJson(res, 400, { error: 'A valid numeric Judge0 language ID is required.' });
    return;
  }

  if (typeof sourceCode !== 'string' && (!Array.isArray(files) || files.length === 0)) {
    sendJson(res, 400, { error: 'Source code or project files must be provided.' });
    return;
  }

  const codeStr = typeof sourceCode === 'string' ? sourceCode : '';
  if (codeStr.length > 100_000) {
    sendJson(res, 413, { error: 'Source code exceeds the 100 KB limit.' });
    return;
  }

  serverMetrics.totalExecutions += 1;
  try {
    const result = await executeWithSandbox({
      judge0LanguageId,
      languageKey: typeof languageKey === 'string' ? languageKey : undefined,
      sourceCode: codeStr,
      stdin: typeof stdin === 'string' ? stdin : '',
      files: Array.isArray(files)
        ? files
            .filter((f) => f && typeof f.path === 'string' && typeof f.content === 'string')
            .slice(0, 25)
        : undefined,
      entryFile: typeof entryFile === 'string' ? entryFile : undefined,
      cpuTimeLimit,
      memoryLimit,
    });

    if (!result.success) {
      serverMetrics.failedExecutions += 1;
    }

    sendJson(res, 200, result);
  } catch (err) {
    serverMetrics.failedExecutions += 1;
    const msg = err?.message || 'Execution backend error.';
    recordError('/api/execute', msg, judge0LanguageId);
    sendJson(res, 502, { error: msg });
  }
}

export async function handleExecuteBatch(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const allowed = checkRateLimit(req, res, {
    maxRequests: 30,
    bucketPrefix: 'exec',
    windowMs: 60_000,
  });
  if (!allowed) return;

  let body;
  try {
    body = await readJsonBody(req, 512 * 1024);
  } catch (err) {
    sendJson(res, err?.statusCode || 400, { error: err?.message || 'Invalid JSON payload.' });
    return;
  }

  const { judge0LanguageId, languageKey, sourceCode, files, entryFile, testCases } = body || {};

  if (typeof judge0LanguageId !== 'number' || !Number.isInteger(judge0LanguageId) || judge0LanguageId <= 0) {
    sendJson(res, 400, { error: 'A valid numeric Judge0 language ID is required.' });
    return;
  }

  if (!Array.isArray(testCases) || testCases.length === 0 || testCases.length > 15) {
    sendJson(res, 400, { error: 'Provide between 1 and 15 test cases.' });
    return;
  }

  const codeStr = typeof sourceCode === 'string' ? sourceCode : '';
  const safeFiles = Array.isArray(files)
    ? files.filter((f) => f && typeof f.path === 'string' && typeof f.content === 'string').slice(0, 25)
    : undefined;

  try {
    const results = [];
    for (const tc of testCases) {
      serverMetrics.totalExecutions += 1;
      const stdinVal = typeof tc?.stdin === 'string' ? tc.stdin : '';
      const expectedVal = typeof tc?.expectedOutput === 'string' ? tc.expectedOutput : '';

      const execRes = await executeWithSandbox({
        judge0LanguageId,
        languageKey: typeof languageKey === 'string' ? languageKey : undefined,
        sourceCode: codeStr,
        stdin: stdinVal,
        files: safeFiles,
        entryFile: typeof entryFile === 'string' ? entryFile : undefined,
      });

      const normalizedActual = execRes.stdout.replace(/\r\n/g, '\n').trim();
      const normalizedExpected = expectedVal.replace(/\r\n/g, '\n').trim();
      const passed = execRes.success && normalizedActual === normalizedExpected;

      if (!execRes.success) {
        serverMetrics.failedExecutions += 1;
      }

      results.push({
        id: String(tc?.id || ''),
        name: String(tc?.name || 'Test Case'),
        passed,
        status: execRes.status,
        expectedOutput: expectedVal,
        actualOutput: execRes.stdout,
        stderr: execRes.stderr,
        compileOutput: execRes.compileOutput,
        timeMs: execRes.timeMs,
        memoryKb: execRes.memoryKb,
      });
    }

    sendJson(res, 200, {
      total: results.length,
      passedCount: results.filter((r) => r.passed).length,
      results,
    });
  } catch (err) {
    const msg = err?.message || 'Test runner execution failed.';
    recordError('/api/execute/batch', msg, judge0LanguageId);
    sendJson(res, 502, { error: msg });
  }
}
