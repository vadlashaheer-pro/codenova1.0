import { GoogleGenAI, Type } from '@google/genai';
import {
  checkRateLimit,
  isSafeRelativeFilePath,
  readJsonBody,
  recordError,
  requireMethod,
  sendJson,
  serverMetrics,
} from './http.mjs';

const NOVA_MODEL = 'gemini-4-hydrogen';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in your deployment environment variables and redeploy.'
    );
    err.statusCode = 503;
    throw err;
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

async function generateWithRetry(fn) {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      const msg = String(err?.message || '');
      const transient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('fetch failed') ||
        msg.includes('ECONNRESET');
      if (!transient || attempt >= 2) throw err;
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
}

function resolveAiErrorStatus(err) {
  if (typeof err?.statusCode === 'number') return err.statusCode;
  const msg = String(err?.message || '');
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) return 403;
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  return 500;
}

export async function handleAiAssist(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const allowed = checkRateLimit(req, res, {
    maxRequests: 20,
    bucketPrefix: 'ai',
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
  } = body || {};

  if (!prompt && !action) {
    sendJson(res, 400, { error: 'A prompt or assistant action is required.' });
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

    const contextParts = [];
    if (language) contextParts.push(`Active Language: ${String(language).slice(0, 60)}`);
    if (fileName) contextParts.push(`Active File: ${String(fileName).slice(0, 120)}`);
    if (selectedCode && typeof selectedCode === 'string' && selectedCode.trim()) {
      contextParts.push(`Selected Code:\n\`\`\`\n${selectedCode.slice(0, 8000)}\n\`\`\``);
    }
    if (code && typeof code === 'string' && code.trim()) {
      contextParts.push(
        `Current Full File Code (${String(fileName || 'active file').slice(0, 80)}):\n\`\`\`\n${code.slice(0, 16000)}\n\`\`\``
      );
    }
    if (Array.isArray(allFiles) && allFiles.length > 1) {
      const otherFilesSummary = allFiles
        .filter((f) => f && typeof f.path === 'string' && f.path !== fileName && typeof f.content === 'string')
        .slice(0, 6)
        .map(
          (f) => `File: ${String(f.path).slice(0, 100)}\n\`\`\`\n${String(f.content).slice(0, 2200)}\n\`\`\``
        )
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
    if (errorOutput && typeof errorOutput === 'string' && errorOutput.trim() && !compileOutput && !stderr) {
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
          .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .map((m) => `${m.role === 'user' ? 'User' : 'Nova AI'}: ${m.content.slice(0, 1500)}`)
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
        model: NOVA_MODEL,
        contents: fullPrompt,
        config: {
          systemInstruction,
        },
      })
    );

    const reply = response.text || 'I could not generate a response for that request.';
    sendJson(res, 200, { reply, model: NOVA_MODEL });
  } catch (err) {
    serverMetrics.failedAiRequests += 1;
    const msg = err?.message || 'Nova AI request failed.';
    recordError('/api/ai/assist', msg);
    sendJson(res, resolveAiErrorStatus(err), { error: msg });
  }
}

export async function handleAiGenerateProject(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const allowed = checkRateLimit(req, res, {
    maxRequests: 20,
    bucketPrefix: 'ai',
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

  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, 2000) : '';
  const preferredLanguage = typeof body?.languageId === 'string' ? body.languageId.trim().slice(0, 40) : '';

  if (!prompt) {
    sendJson(res, 400, { error: 'Describe the project you want Nova AI to generate.' });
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
        model: NOVA_MODEL,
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
    const parsed = JSON.parse(rawText);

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

    sendJson(res, 200, {
      projectName: String(parsed.projectName || 'Nova AI Generated Project').slice(0, 100),
      description: String(parsed.description || prompt).slice(0, 300),
      languageId: safeLangId,
      isWebProject: Boolean(parsed.isWebProject || safeLangId === 'web-playground'),
      summary: String(parsed.summary || 'Multi-file project generated by Nova AI.').slice(0, 800),
      files: sanitizedFiles,
      testCases: sanitizedTests,
      model: NOVA_MODEL,
    });
  } catch (err) {
    serverMetrics.failedAiRequests += 1;
    const msg = err?.message || 'Unable to generate project with Nova AI.';
    recordError('/api/ai/generate-project', msg);
    sendJson(res, resolveAiErrorStatus(err), { error: msg });
  }
}
