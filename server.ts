import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const JUDGE0_BASE_URL = (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/+$/, '');
const IS_PROD = process.env.NODE_ENV === 'production';
const FOUNDER_SESSION_SECRET =
  process.env.FOUNDER_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function getConfiguredFounderCode(): string {
  const envCode = process.env.FOUNDER_ACCESS_CODE?.trim();
  return envCode && envCode.length > 0 ? envCode : '242464';
}

function timingSafeCodeMatch(candidate: string, expected: string): boolean {
  const hashA = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signFounderToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ edition: 'founder', iat: Date.now(), nonce: crypto.randomBytes(8).toString('hex') })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', FOUNDER_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyFounderToken(token: string): boolean {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', FOUNDER_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return timingSafeCodeMatch(sig, expectedSig);
}

// ---------------------------------------------------------------------------
// Telemetry & Rate Limiting (in-memory operational counters)
// ---------------------------------------------------------------------------
interface ErrorLogEntry {
  timestamp: string;
  endpoint: string;
  message: string;
  languageId?: number | string;
}

const serverMetrics = {
  startedAt: new Date().toISOString(),
  totalExecutions: 0,
  failedExecutions: 0,
  totalAiRequests: 0,
  failedAiRequests: 0,
  recentErrors: [] as ErrorLogEntry[],
  rateLimitHits: 0,
};

function recordError(endpoint: string, message: string, languageId?: number | string) {
  serverMetrics.recentErrors.unshift({
    timestamp: new Date().toISOString(),
    endpoint,
    message: message.slice(0, 300),
    languageId,
  });
  if (serverMetrics.recentErrors.length > 40) {
    serverMetrics.recentErrors.pop();
  }
}

interface RateBucket {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateBucket>();

function createRateLimiter(
  maxRequests: number,
  bucketPrefix: string,
  windowMs = 60_000,
  customMessage?: string
) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : req.socket.remoteAddress) || 'unknown';
    const key = `${bucketPrefix}:${ip}`;
    const now = Date.now();

    let bucket = rateBuckets.get(key);
    if (!bucket) {
      bucket = { timestamps: [] };
      rateBuckets.set(key, bucket);
    }
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

    if (bucket.timestamps.length >= maxRequests) {
      serverMetrics.rateLimitHits += 1;
      res.status(429).json({
        error:
          customMessage ||
          `Rate limit exceeded (${maxRequests} requests per ${Math.round(windowMs / 1000)}s). Please wait briefly before retrying.`,
      });
      return;
    }

    bucket.timestamps.push(now);
    next();
  };
}

// ---------------------------------------------------------------------------
// Judge0 Sandboxed Execution Service Helpers
// ---------------------------------------------------------------------------
function getJudge0Headers(): Record<string, string> {
  const headers: Record<string, string> = {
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

function toBase64(value: string): string {
  return Buffer.from(value, 'utf-8').toString('base64');
}

function fromBase64(value: string | null | undefined): string {
  if (!value) return '';
  try {
    return Buffer.from(value, 'base64').toString('utf-8');
  } catch {
    return value;
  }
}

interface Judge0Language {
  id: number;
  name: string;
}

let cachedLanguages: { fetchedAt: number; languages: Judge0Language[]; latencyMs: number } | null = null;

async function fetchJudge0Languages(forceRefresh = false): Promise<{
  languages: Judge0Language[];
  latencyMs: number;
  online: boolean;
  error?: string;
}> {
  const now = Date.now();
  if (!forceRefresh && cachedLanguages && now - cachedLanguages.fetchedAt < 10 * 60_000) {
    return {
      languages: cachedLanguages.languages,
      latencyMs: cachedLanguages.latencyMs,
      online: true,
    };
  }

  const start = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${JUDGE0_BASE_URL}/languages`, {
      method: 'GET',
      headers: getJudge0Headers(),
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;
    if (!response.ok) {
      throw new Error(`Judge0 returned HTTP ${response.status}`);
    }
    const languages = (await response.json()) as Judge0Language[];
    if (!Array.isArray(languages)) {
      throw new Error('Unexpected response format from Judge0 /languages');
    }
    cachedLanguages = { fetchedAt: now, languages, latencyMs };
    return { languages, latencyMs, online: true };
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    return {
      languages: cachedLanguages?.languages || [],
      latencyMs,
      online: false,
      error: err?.message || 'Unable to reach Judge0 execution engine',
    };
  } finally {
    clearTimeout(timeout);
  }
}

export interface ParsedDiagnostic {
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning';
}

function parseDiagnostics(compileOutput: string, stderr: string): ParsedDiagnostic[] {
  const combined = `${compileOutput}\n${stderr}`.trim();
  if (!combined) return [];

  const diagnostics: ParsedDiagnostic[] = [];
  const lines = combined.split('\n');

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // GCC / Clang / Rust / Go / TypeScript / Java style: file.ext:12:5: error: message
    const colonMatch = trimmed.match(/^(?:[^\s:]+):(\d+)(?::(\d+))?:\s*(error|warning|fatal error|note)?\s*:?\s*(.+)$/i);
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

interface MultiFileEntry {
  path: string;
  content: string;
}

function isSafeRelativeFilePath(filePath: string): boolean {
  if (!filePath || filePath.length > 160) return false;
  if (filePath.startsWith('/') || filePath.startsWith('\\') || filePath.includes('..')) return false;
  if (filePath.includes('\0')) return false;
  return /^[a-zA-Z0-9._\-/]+$/.test(filePath);
}

function shellQuote(arg: string): string {
  return `'${arg.replace(/'/g, "'\\''")}'`;
}

async function buildMultiFileZipBase64(
  files: MultiFileEntry[],
  entryFile: string,
  languageKey: string
): Promise<string | null> {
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

interface ExecutionRequestPayload {
  judge0LanguageId: number;
  languageKey?: string;
  sourceCode: string;
  stdin?: string;
  files?: MultiFileEntry[];
  entryFile?: string;
  cpuTimeLimit?: number;
  memoryLimit?: number;
}

interface ExecutionResult {
  token: string;
  statusId: number;
  status: string;
  success: boolean;
  stdout: string;
  stderr: string;
  compileOutput: string;
  message: string;
  timeMs: number;
  memoryKb: number;
  exitCode: number | null;
  diagnostics: ParsedDiagnostic[];
  multiFileUsed: boolean;
}

const WANDBOX_COMPILER_MAP: Record<string, string> = {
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

async function runOnWandbox(payload: ExecutionRequestPayload): Promise<ExecutionResult> {
  const langKey = (payload.languageKey || '').toLowerCase();
  const compiler = WANDBOX_COMPILER_MAP[langKey];
  if (!compiler) {
    throw new Error(
      `Primary Judge0 worker returned an error and no secondary sandbox runtime is mapped for "${langKey || payload.judge0LanguageId}". Configure JUDGE0_API_URL / JUDGE0_API_KEY in Settings -> Secrets for dedicated execution.`
    );
  }

  const start = Date.now();
  const extraFiles = Array.isArray(payload.files)
    ? payload.files
        .filter((f) => isSafeRelativeFilePath(f.path) && f.path !== payload.entryFile)
        .slice(0, 20)
        .map((f) => ({ file: f.path, code: f.content }))
    : [];

  const body: Record<string, any> = {
    compiler,
    code: payload.sourceCode,
    stdin: typeof payload.stdin === 'string' ? payload.stdin.slice(0, 20000) : '',
  };
  if (extraFiles.length > 0) {
    body.codes = extraFiles;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22_000);
  try {
    const res = await fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const timeMs = Date.now() - start;

    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Secondary sandbox rejected submission (HTTP ${res.status}): ${txt.slice(0, 180)}`);
    }

    const data = (await res.json()) as {
      status?: string;
      signal?: string;
      compiler_output?: string;
      compiler_error?: string;
      program_output?: string;
      program_error?: string;
    };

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
  } finally {
    clearTimeout(timeout);
  }
}

async function executeWithSandbox(payload: ExecutionRequestPayload): Promise<ExecutionResult> {
  try {
    return await runOnJudge0(payload);
  } catch (judge0Err: any) {
    const msg = String(judge0Err?.message || '');
    const isTransientGatewayFailure =
      msg.includes('HTTP 502') ||
      msg.includes('HTTP 503') ||
      msg.includes('HTTP 504') ||
      msg.includes('HTTP 500') ||
      msg.includes('HTTP 429') ||
      msg.includes('fetch failed');

    if (isTransientGatewayFailure && payload.languageKey && WANDBOX_COMPILER_MAP[payload.languageKey.toLowerCase()]) {
      return await runOnWandbox(payload);
    }
    throw judge0Err;
  }
}

async function runOnJudge0(payload: ExecutionRequestPayload): Promise<ExecutionResult> {
  const stdinStr = typeof payload.stdin === 'string' ? payload.stdin.slice(0, 20000) : '';
  const cpuLimit = Math.min(Math.max(Number(payload.cpuTimeLimit) || 5, 1), 15);
  const memLimit = Math.min(Math.max(Number(payload.memoryLimit) || 128000, 16000), 512000);

  let bodyPayload: Record<string, any>;
  let multiFileUsed = false;

  if (
    Array.isArray(payload.files) &&
    payload.files.length > 1 &&
    payload.languageKey
  ) {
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
  const submitRes = await fetch(`${JUDGE0_BASE_URL}/submissions?base64_encoded=true&wait=false`, {
    method: 'POST',
    headers: getJudge0Headers(),
    body: JSON.stringify(bodyPayload),
  });

  if (!submitRes.ok) {
    const errText = await submitRes.text().catch(() => '');
    throw new Error(`Execution service rejected submission (HTTP ${submitRes.status}): ${errText.slice(0, 200)}`);
  }

  const submitData = (await submitRes.json()) as { token?: string };
  if (!submitData.token) {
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

    const pollRes = await fetch(
      `${JUDGE0_BASE_URL}/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=${fields}`,
      {
        method: 'GET',
        headers: getJudge0Headers(),
      }
    );

    if (!pollRes.ok) {
      throw new Error(`Failed to fetch execution result (HTTP ${pollRes.status}).`);
    }

    const data = (await pollRes.json()) as {
      stdout?: string | null;
      stderr?: string | null;
      compile_output?: string | null;
      message?: string | null;
      time?: string | null;
      memory?: number | null;
      exit_code?: number | null;
      status?: { id: number; description: string };
    };

    const statusId = data.status?.id ?? 0;
    // Status 1 = In Queue, Status 2 = Processing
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
      success: statusId === 3, // Accepted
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

// ---------------------------------------------------------------------------
// Gemini Nova AI Client (Server-side only)
// ---------------------------------------------------------------------------
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ---------------------------------------------------------------------------
// Express App Setup
// ---------------------------------------------------------------------------
async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  const executeRateLimiter = createRateLimiter(30, 'exec');
  const aiRateLimiter = createRateLimiter(20, 'ai');
  const founderVerifyRateLimiter = createRateLimiter(
    10,
    'founder_verify',
    5 * 60_000,
    'Too many access-code attempts. Please wait a few minutes and try again.'
  );

  // Exclusive Founder Access Code Verification (Server-side only; never exposed in client bundle)
  const FOUNDER_DEDICATION = {
    name: 'MR. SHAREEF',
    title: 'FOUNDER OF APPLOGIC',
    badge: 'Exclusive Tribute Edition',
    welcomeLine: 'Welcome to Your Exclusive Experience.',
    message:
      'This exclusive experience is dedicated to Mr. Shareef, Founder of AppLogic. A celebration of creativity, innovation, leadership and the endless possibilities of technology.',
  };

  app.post('/api/founder/verify', founderVerifyRateLimiter, (req: Request, res: Response) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!rawCode || rawCode.length > 64) {
      res.status(401).json({
        verified: false,
        error: "That isn't the right code. Please try again.",
      });
      return;
    }

    const expectedCode = getConfiguredFounderCode();
    if (!timingSafeCodeMatch(rawCode, expectedCode)) {
      res.status(401).json({
        verified: false,
        error: "That isn't the right code. Please try again.",
      });
      return;
    }

    res.json({
      verified: true,
      token: signFounderToken(),
      dedication: FOUNDER_DEDICATION,
    });
  });

  app.get('/api/founder/session', (req: Request, res: Response) => {
    const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!verifyFounderToken(token)) {
      res.status(401).json({ verified: false });
      return;
    }
    res.json({ verified: true, dedication: FOUNDER_DEDICATION });
  });

  // Health & Execution Engine Status
  app.get('/api/system/status', async (_req: Request, res: Response) => {
    const judge0Status = await fetchJudge0Languages(false);
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );

    res.json({
      service: 'CodeNova Backend API',
      startedAt: serverMetrics.startedAt,
      uptimeSeconds: Math.floor(process.uptime()),
      executionEngine: {
        provider: 'Judge0 CE Sandboxed Engine',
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
  });

  // Live Judge0 Language Catalog
  app.get('/api/execution/languages', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === 'true';
    const result = await fetchJudge0Languages(forceRefresh);
    res.json(result);
  });

  // Single or Multi-File Sandboxed Code Execution
  app.post('/api/execute', executeRateLimiter, async (req: Request, res: Response) => {
    const { judge0LanguageId, languageKey, sourceCode, stdin, files, entryFile, cpuTimeLimit, memoryLimit } =
      req.body || {};

    if (typeof judge0LanguageId !== 'number' || !Number.isInteger(judge0LanguageId) || judge0LanguageId <= 0) {
      res.status(400).json({ error: 'A valid numeric Judge0 language ID is required.' });
      return;
    }

    if (typeof sourceCode !== 'string' && (!Array.isArray(files) || files.length === 0)) {
      res.status(400).json({ error: 'Source code or project files must be provided.' });
      return;
    }

    const codeStr = typeof sourceCode === 'string' ? sourceCode : '';
    if (codeStr.length > 100_000) {
      res.status(413).json({ error: 'Source code exceeds the 100 KB limit.' });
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
              .filter((f: any) => f && typeof f.path === 'string' && typeof f.content === 'string')
              .slice(0, 25)
          : undefined,
        entryFile: typeof entryFile === 'string' ? entryFile : undefined,
        cpuTimeLimit,
        memoryLimit,
      });

      if (!result.success) {
        serverMetrics.failedExecutions += 1;
      }

      res.json(result);
    } catch (err: any) {
      serverMetrics.failedExecutions += 1;
      const msg = err?.message || 'Execution backend error.';
      recordError('/api/execute', msg, judge0LanguageId);
      res.status(502).json({ error: msg });
    }
  });

  // Batch Test Runner Execution
  app.post('/api/execute/batch', executeRateLimiter, async (req: Request, res: Response) => {
    const { judge0LanguageId, languageKey, sourceCode, files, entryFile, testCases } = req.body || {};

    if (typeof judge0LanguageId !== 'number' || !Number.isInteger(judge0LanguageId) || judge0LanguageId <= 0) {
      res.status(400).json({ error: 'A valid numeric Judge0 language ID is required.' });
      return;
    }

    if (!Array.isArray(testCases) || testCases.length === 0 || testCases.length > 15) {
      res.status(400).json({ error: 'Provide between 1 and 15 test cases.' });
      return;
    }

    const codeStr = typeof sourceCode === 'string' ? sourceCode : '';
    const safeFiles = Array.isArray(files)
      ? files
          .filter((f: any) => f && typeof f.path === 'string' && typeof f.content === 'string')
          .slice(0, 25)
      : undefined;

    try {
      const results = [];
      for (const tc of testCases) {
        serverMetrics.totalExecutions += 1;
        const stdinVal = typeof tc.stdin === 'string' ? tc.stdin : '';
        const expectedVal = typeof tc.expectedOutput === 'string' ? tc.expectedOutput : '';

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
          id: String(tc.id || ''),
          name: String(tc.name || 'Test Case'),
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

      res.json({
        total: results.length,
        passedCount: results.filter((r) => r.passed).length,
        results,
      });
    } catch (err: any) {
      const msg = err?.message || 'Test runner execution failed.';
      recordError('/api/execute/batch', msg, judge0LanguageId);
      res.status(502).json({ error: msg });
    }
  });

  // Helper with 1 transient retry for Gemini calls
  async function generateWithRetry<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err: any) {
      const msg = String(err?.message || '');
      const transient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('fetch failed') ||
        msg.includes('ECONNRESET');
      if (!transient) throw err;
      await new Promise((r) => setTimeout(r, 700));
      return await fn();
    }
  }

  // Nova AI Coding Assistant (Strictly separated from code execution)
  app.post('/api/ai/assist', aiRateLimiter, async (req: Request, res: Response) => {
    const {
      action,
      prompt,
      code,
      selectedCode,
      language,
      fileName,
      allFiles,
      stdout,
      stderr,
      compileOutput,
      executionStatus,
      errorOutput,
      targetLanguage,
      history,
    } = req.body || {};

    if (!prompt && !action) {
      res.status(400).json({ error: 'A prompt or assistant action is required.' });
      return;
    }

    serverMetrics.totalAiRequests += 1;

    try {
      const ai = getGeminiClient();

      const systemInstruction = [
        'You are Nova AI, an expert senior software engineer, compiler debugger, and coding mentor inside CodeNova Cloud IDE.',
        'Respond clearly with well-structured Markdown and properly language-tagged fenced code blocks.',
        'CRITICAL RULE: You are an AI coding assistant, NOT a compiler or runtime. Never pretend your response is real execution output or fabricate stdout/stderr from running a program.',
        'When fixing, optimizing, commenting, generating, or converting code, briefly explain what you changed and provide ONE complete, clean, runnable fenced code block for the active file so the developer can preview the diff and apply it directly.',
      ].join(' ');

      const contextParts: string[] = [];
      if (language) contextParts.push(`Active Language: ${String(language).slice(0, 60)}`);
      if (fileName) contextParts.push(`Active File: ${String(fileName).slice(0, 120)}`);
      if (selectedCode && typeof selectedCode === 'string' && selectedCode.trim()) {
        contextParts.push(`Selected Code:\n\`\`\`\n${selectedCode.slice(0, 8000)}\n\`\`\``);
      }
      if (code && typeof code === 'string' && code.trim()) {
        contextParts.push(`Current Full File Code (${String(fileName || 'active file').slice(0, 80)}):\n\`\`\`\n${code.slice(0, 16000)}\n\`\`\``);
      }
      if (Array.isArray(allFiles) && allFiles.length > 1) {
        const otherFilesSummary = allFiles
          .filter((f: any) => f && typeof f.path === 'string' && f.path !== fileName && typeof f.content === 'string')
          .slice(0, 6)
          .map((f: any) => `File: ${String(f.path).slice(0, 100)}\n\`\`\`\n${String(f.content).slice(0, 2200)}\n\`\`\``)
          .join('\n\n');
        if (otherFilesSummary) {
          contextParts.push(`Other Project Files:\n${otherFilesSummary}`);
        }
      }
      if (executionStatus && typeof executionStatus === 'string') {
        contextParts.push(`Latest Execution Status: ${executionStatus.slice(0, 120)}`);
      }
      if (compileOutput && typeof compileOutput === 'string' && compileOutput.trim()) {
        contextParts.push(`Compiler Output:\n\`\`\`\n${compileOutput.slice(0, 4000)}\n\`\`\``);
      }
      if (stderr && typeof stderr === 'string' && stderr.trim()) {
        contextParts.push(`Standard Error (stderr):\n\`\`\`\n${stderr.slice(0, 4000)}\n\`\`\``);
      }
      if (stdout && typeof stdout === 'string' && stdout.trim()) {
        contextParts.push(`Standard Output (stdout):\n\`\`\`\n${stdout.slice(0, 2500)}\n\`\`\``);
      }
      if (
        errorOutput &&
        typeof errorOutput === 'string' &&
        errorOutput.trim() &&
        !compileOutput &&
        !stderr
      ) {
        contextParts.push(`Compiler / Runtime Error Output:\n\`\`\`\n${errorOutput.slice(0, 4000)}\n\`\`\``);
      }

      let taskDirective = typeof prompt === 'string' ? prompt.slice(0, 4000) : '';
      switch (action) {
        case 'explain':
          taskDirective =
            taskDirective ||
            'Explain clearly how this code works, step by step, including key logic, edge cases, and time/space complexity where relevant.';
          break;
        case 'explain-lines':
          taskDirective =
            taskDirective ||
            'Explain this code line by line (or logical block by block) in beginner-friendly, crystal-clear language so a developer can follow every step.';
          break;
        case 'fix':
        case 'debug':
          taskDirective =
            taskDirective ||
            'Analyze the current code and any compiler or runtime errors above. Identify the exact root cause of every syntax, logic, or runtime bug, explain the fix concisely, and provide the complete corrected file in a single fenced code block.';
          break;
        case 'optimize':
          taskDirective =
            taskDirective ||
            'Optimize this code for performance, readability, and clean architecture. Explain the improvements and provide the complete updated file in a single fenced code block.';
          break;
        case 'comment':
          taskDirective =
            taskDirective ||
            'Add concise, helpful docstrings and inline comments explaining the key logic, and return the complete commented file in a single fenced code block.';
          break;
        case 'explain-error':
          taskDirective =
            taskDirective ||
            'Explain the exact root cause of the compiler or runtime error above in clear terms, and provide the complete corrected file in a single fenced code block.';
          break;
        case 'convert':
          taskDirective =
            taskDirective ||
            `Convert the provided code cleanly and idiomatically to ${String(targetLanguage || 'Python').slice(0, 40)}, preserving all behavior. Provide the complete converted file in a single fenced code block.`;
          break;
        case 'generate':
          taskDirective =
            taskDirective ||
            `Generate a clean, complete, runnable program in ${String(language || 'Python').slice(0, 40)} with clear comments and sample output explanation.`;
          break;
        default:
          break;
      }

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .filter(
              (m: any) =>
                m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
            )
            .map((m: any) => `${m.role === 'user' ? 'User' : 'Nova AI'}: ${m.content.slice(0, 1500)}`)
            .join('\n\n')
        : '';

      const fullPrompt = [
        contextParts.length > 0 ? `--- WORKSPACE CONTEXT ---\n${contextParts.join('\n\n')}` : '',
        conversationHistory ? `--- RECENT CONVERSATION ---\n${conversationHistory}` : '',
        `--- REQUEST ---\n${taskDirective}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: fullPrompt,
          config: {
            systemInstruction,
          },
        })
      );

      const reply = response.text || 'I could not generate a response for that request.';
      res.json({ reply, model: 'gemini-4-hydrogen' });
    } catch (err: any) {
      serverMetrics.failedAiRequests += 1;
      const msg = err?.message || 'Nova AI request failed.';
      recordError('/api/ai/assist', msg);
      const statusCode =
        msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : msg.includes('403') || msg.includes('API_KEY_INVALID')
            ? 403
            : 500;
      res.status(statusCode).json({ error: msg });
    }
  });

  // Nova AI Multi-File Project Generator (Structured JSON)
  app.post('/api/ai/generate-project', aiRateLimiter, async (req: Request, res: Response) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 2000) : '';
    const preferredLanguage =
      typeof req.body?.languageId === 'string' ? req.body.languageId.trim().slice(0, 40) : '';

    if (!prompt) {
      res.status(400).json({ error: 'Describe the project you want Nova AI to generate.' });
      return;
    }

    serverMetrics.totalAiRequests += 1;

    try {
      const ai = getGeminiClient();

      const validLanguageIds = [
        'web-playground',
        'python',
        'javascript',
        'typescript',
        'java',
        'c',
        'cpp',
        'go',
        'rust',
        'php',
        'ruby',
        'sqlite',
      ];

      const systemInstruction = [
        'You are Nova AI Project Architect inside CodeNova Cloud IDE.',
        'Generate complete, working, well-structured multi-file software projects tailored to the user request.',
        `Choose languageId strictly from: ${validLanguageIds.join(', ')}. Use "web-playground" with index.html, style.css, and script.js for frontend websites, calculators, portfolios, dashboards, or interactive web apps.`,
        'Every file must have clean, production-quality, runnable code with zero placeholders or TODOs.',
        'Keep file paths clean relative paths (e.g., index.html, style.css, script.js, main.py, utils/helpers.py). Generate between 2 and 6 files.',
      ].join(' ');

      const userMessage = [
        `Build a complete project for this request: "${prompt}"`,
        preferredLanguage
          ? `Preferred language/runtime if suitable: ${preferredLanguage}`
          : 'Choose the best matching languageId from the allowed list.',
      ].join('\n');

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userMessage,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                projectName: { type: Type.STRING },
                description: { type: Type.STRING },
                languageId: { type: Type.STRING },
                isWebProject: { type: Type.BOOLEAN },
                summary: { type: Type.STRING },
                files: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      path: { type: Type.STRING },
                      content: { type: Type.STRING },
                      responsibility: { type: Type.STRING },
                    },
                    required: ['path', 'content', 'responsibility'],
                  },
                },
                testCases: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      stdin: { type: Type.STRING },
                      expectedOutput: { type: Type.STRING },
                    },
                    required: ['name', 'stdin', 'expectedOutput'],
                  },
                },
              },
              required: ['projectName', 'description', 'languageId', 'isWebProject', 'summary', 'files'],
            },
          },
        })
      );

      const rawText = response.text || '{}';
      const parsed = JSON.parse(rawText) as {
        projectName?: string;
        description?: string;
        languageId?: string;
        isWebProject?: boolean;
        summary?: string;
        files?: { path: string; content: string; responsibility: string }[];
        testCases?: { name: string; stdin: string; expectedOutput: string }[];
      };

      const safeLangId = validLanguageIds.includes(parsed.languageId || '')
        ? String(parsed.languageId)
        : preferredLanguage && validLanguageIds.includes(preferredLanguage)
          ? preferredLanguage
          : 'python';

      const sanitizedFiles = (Array.isArray(parsed.files) ? parsed.files : [])
        .map((f) => ({
          path: String(f.path || '')
            .trim()
            .replace(/^\/+/, ''),
          content: String(f.content || '').slice(0, 40_000),
          responsibility: String(f.responsibility || 'Project source file').slice(0, 200),
        }))
        .filter((f) => isSafeRelativeFilePath(f.path) && f.content.length > 0)
        .slice(0, 10);

      if (sanitizedFiles.length === 0) {
        throw new Error('Nova AI returned an empty project structure. Please try refining your prompt.');
      }

      const sanitizedTests = (Array.isArray(parsed.testCases) ? parsed.testCases : [])
        .slice(0, 5)
        .map((tc, idx) => ({
          name: String(tc.name || `Test Case ${idx + 1}`).slice(0, 80),
          stdin: String(tc.stdin || '').slice(0, 2000),
          expectedOutput: String(tc.expectedOutput || '').slice(0, 2000),
        }));

      res.json({
        projectName: String(parsed.projectName || 'Nova AI Generated Project').slice(0, 100),
        description: String(parsed.description || prompt).slice(0, 300),
        languageId: safeLangId,
        isWebProject: Boolean(parsed.isWebProject || safeLangId === 'web-playground'),
        summary: String(parsed.summary || 'Multi-file project generated by Nova AI.').slice(0, 800),
        files: sanitizedFiles,
        testCases: sanitizedTests,
        model: 'gemini-4-hydrogen',
      });
    } catch (err: any) {
      serverMetrics.failedAiRequests += 1;
      const msg = err?.message || 'Unable to generate project with Nova AI.';
      recordError('/api/ai/generate-project', msg);
      res.status(500).json({ error: msg });
    }
  });

  // Mount Vite Dev Middleware or Static Production Build
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeNova server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CodeNova server:', err);
  process.exit(1);
});
