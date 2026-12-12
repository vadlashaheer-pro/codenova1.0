import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Bot,
  Check,
  Code2,
  Copy,
  FileCode2,
  FolderKanban,
  Loader2,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { LANGUAGE_REGISTRY } from '../data/languages';
import { ExperienceEdition, GeneratedProjectPayload } from '../types/ide';

interface AiAssistantViewProps {
  edition: ExperienceEdition;
  onOpenCodeInCompiler: (languageId: string, code: string, title?: string) => void;
  onOpenGeneratedProject: (payload: GeneratedProjectPayload) => void;
}

interface StudioMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  prompt?: string;
}

const STUDIO_SUGGESTIONS = [
  {
    title: 'Generate Python Calculator',
    prompt: 'Create a clean Python calculator program with support for +, -, *, /, power, and input validation.',
    lang: 'python',
  },
  {
    title: 'Explain C++ Pointers & References',
    prompt: 'Explain C++ pointers vs references clearly with a complete runnable C++ example.',
    lang: 'cpp',
  },
  {
    title: 'Convert Python to Java',
    prompt: 'Write a quicksort implementation in Java converted cleanly from Pythonic style, with comments.',
    lang: 'java',
  },
  {
    title: 'Optimize SQL Analytics Query',
    prompt: 'Write a SQLite analytics script that creates sample sales tables and computes monthly revenue growth using window functions.',
    lang: 'sqlite',
  },
];

const PROJECT_PRESETS = [
  'Build a responsive personal portfolio website using HTML, CSS, and JavaScript with dark aesthetics and project cards.',
  'Create a modern interactive scientific calculator web app with clean styling, history log, and keyboard support.',
  'Build a modular Python task & budget analyzer with separate helper modules and formatted summary reports.',
  'Create a responsive interactive Kanban board web application using HTML, CSS, and vanilla JavaScript.',
];

export function AiAssistantView({
  edition,
  onOpenCodeInCompiler,
  onOpenGeneratedProject,
}: AiAssistantViewProps) {
  const isFounder = edition === 'founder';
  const [mode, setMode] = useState<'chat' | 'project'>('chat');

  // Chat state
  const [selectedLangId, setSelectedLangId] = useState('python');
  const [messages, setMessages] = useState<StudioMessage[]>([
    {
      id: 'intro',
      role: 'assistant',
      content:
        'Welcome to **Nova AI Studio**. Generate complete programs, debug snippets, explain algorithms step by step, convert code across languages, or switch to **Multi-File Project Builder** to scaffold full applications.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Project Builder state
  const [projectPrompt, setProjectPrompt] = useState('');
  const [projectLang, setProjectLang] = useState('web-playground');
  const [generatingProject, setGeneratingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [generatedProject, setGeneratedProject] = useState<GeneratedProjectPayload | null>(null);
  const [previewFilePath, setPreviewFilePath] = useState<string>('');

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const activeLangObj =
    LANGUAGE_REGISTRY.find((l) => l.id === selectedLangId) || LANGUAGE_REGISTRY[0];

  const sendChat = async (promptText: string, langOverride?: string, isRegenerate = false) => {
    if (!promptText.trim() || loading) return;
    const langId = langOverride || selectedLangId;
    if (langOverride) setSelectedLangId(langOverride);
    const langName = LANGUAGE_REGISTRY.find((l) => l.id === langId)?.name || 'Python';

    setLastPrompt(promptText);
    const nextHistory = isRegenerate
      ? messages.slice(0, -1)
      : [
          ...messages,
          { id: `u_${Date.now()}`, role: 'user' as const, content: promptText, prompt: promptText },
        ];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const response = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          prompt: promptText,
          language: langName,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Assistant error (${response.status})`);
      }

      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', content: data.reply || 'No response.' },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: `**Nova AI Error:** ${err?.message || 'Unable to reach AI backend.'}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateProject = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = projectPrompt.trim();
    if (!trimmed || generatingProject) return;

    setGeneratingProject(true);
    setProjectError(null);
    setGeneratedProject(null);

    try {
      const response = await fetch('/api/ai/generate-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          languageId: projectLang || undefined,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Unable to generate multi-file project.');
      }
      const payload = data as GeneratedProjectPayload;
      setGeneratedProject(payload);
      setPreviewFilePath(payload.files[0]?.path || '');
    } catch (err: any) {
      setProjectError(err?.message || 'Project generation failed.');
    } finally {
      setGeneratingProject(false);
    }
  };

  const extractBestCodeBlock = (markdown: string): string | null => {
    const matches = Array.from(markdown.matchAll(/```[a-zA-Z0-9_+-]*\n([\s\S]*?)```/g));
    if (matches.length === 0) return null;
    let best = matches[0][1];
    for (const m of matches) {
      if (m[1].length >= best.length) best = m[1];
    }
    return best.trimEnd() + '\n';
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore
    }
  };

  const cardSurface = isFounder
    ? 'bg-[#0C0C10] border-[#D4AF37]/25'
    : 'bg-white dark:bg-[#0F1524] border-slate-200 dark:border-slate-800';
  const primaryBtn = isFounder
    ? 'bg-gradient-to-r from-[#C89F2E] to-[#E5C158] hover:brightness-110 text-[#090806] font-semibold'
    : 'bg-blue-600 hover:bg-blue-500 text-white font-semibold';

  const activePreviewFile =
    generatedProject?.files.find((f) => f.path === previewFilePath) || generatedProject?.files[0];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5">
          <p
            className={`text-xs font-semibold uppercase tracking-wider ${
              isFounder ? 'text-[#E5C158]' : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            Nova AI Coding Studio
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            AI Assistant &amp; Project Architect
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Generate working code, debug tricky errors, convert between languages, or architect complete multi-file projects and open them straight into the compiler.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 p-1 bg-slate-100 dark:bg-[#0B101D] shrink-0">
          <button
            type="button"
            onClick={() => setMode('chat')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'chat'
                ? primaryBtn
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            AI Coding Chat
          </button>
          <button
            type="button"
            onClick={() => setMode('project')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              mode === 'project'
                ? primaryBtn
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            Multi-File Project Builder
          </button>
        </div>
      </div>

      {/* MODE 1: AI CODING CHAT */}
      {mode === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Rail: Language & Quick Prompts */}
          <div className="space-y-4">
            <div className={`rounded-xl border p-4 space-y-3 ${cardSurface}`}>
              <label className="block text-xs font-semibold">Target Language Context</label>
              <select
                value={selectedLangId}
                onChange={(e) => setSelectedLangId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium"
              >
                {LANGUAGE_REGISTRY.filter(
                  (l) => l.executionMode === 'judge0' || l.executionMode === 'web-preview'
                ).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generated code snippets can be launched straight into the {activeLangObj.name} compiler.
              </p>
            </div>

            <div className={`rounded-xl border p-4 space-y-2.5 ${cardSurface}`}>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quick Prompts
              </h2>
              <div className="space-y-2">
                {STUDIO_SUGGESTIONS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    disabled={loading}
                    onClick={() => void sendChat(item.prompt, item.lang)}
                    className="w-full text-left px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 transition-colors space-y-0.5"
                  >
                    <p className="text-xs font-semibold">{item.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Main Chat Area */}
          <div className={`lg:col-span-2 rounded-xl border flex flex-col h-[620px] overflow-hidden ${cardSurface}`}>
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Bot className={`w-4 h-4 ${isFounder ? 'text-[#E5C158]' : 'text-blue-500'}`} />
                <span>Nova AI · {activeLangObj.name}</span>
              </div>
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([messages[0]]);
                    setLastPrompt(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear Chat
                </button>
              )}
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, idx) => {
                const snippet = msg.role === 'assistant' ? extractBestCodeBlock(msg.content) : null;
                const isLatestAssistant =
                  msg.role === 'assistant' && idx === messages.length - 1 && idx > 0;

                return (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-4 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? isFounder
                          ? 'bg-gradient-to-r from-[#B88D1E] to-[#D4AF37] text-[#090806] font-medium ml-12'
                          : 'bg-blue-600 text-white ml-12'
                        : 'bg-slate-50 dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 mr-6'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="space-y-3 break-words [&_pre]:bg-[#050811] [&_pre]:text-slate-100 [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre]:text-xs [&_code]:font-mono-code [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                        {(snippet || isLatestAssistant) && (
                          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                            {snippet && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenCodeInCompiler(
                                      selectedLangId,
                                      snippet,
                                      `Nova AI ${activeLangObj.name} Program`
                                    )
                                  }
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs ${primaryBtn}`}
                                >
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                  Open in Compiler
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(msg.id, snippet)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                                >
                                  {copiedId === msg.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      Copy Code
                                    </>
                                  )}
                                </button>
                              </>
                            )}
                            {isLatestAssistant && lastPrompt && !loading && (
                              <button
                                type="button"
                                onClick={() => void sendChat(lastPrompt, undefined, true)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:text-slate-200"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Regenerate
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
                  <Loader2 className={`w-4 h-4 animate-spin ${isFounder ? 'text-[#E5C158]' : 'text-blue-500'}`} />
                  <span>Nova AI is composing your response...</span>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = input.trim();
                if (!val) return;
                setInput('');
                void sendChat(val);
              }}
              className="p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Nova AI to write, explain, debug, or convert any program..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs disabled:opacity-45 ${primaryBtn}`}
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODE 2: MULTI-FILE PROJECT BUILDER */}
      {mode === 'project' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleGenerateProject(e)}
            className={`rounded-xl border p-6 space-y-4 ${cardSurface}`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <Sparkles className={`w-4 h-4 ${isFounder ? 'text-[#E5C158]' : 'text-blue-500'}`} />
                  Describe Your Multi-File Project
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nova AI generates cleanly separated files (HTML/CSS/JS, Python modules, C++/Java packages) ready to run and preview immediately.
                </p>
              </div>
              <select
                value={projectLang}
                onChange={(e) => setProjectLang(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium"
              >
                <option value="web-playground">Web Playground (HTML + CSS + JS)</option>
                <option value="python">Python 3 (Multi-File)</option>
                <option value="javascript">JavaScript (Node.js)</option>
                <option value="cpp">C++ (Multi-File)</option>
                <option value="java">Java (Multi-File)</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
              </select>
            </div>

            <textarea
              rows={3}
              value={projectPrompt}
              onChange={(e) => setProjectPrompt(e.target.value)}
              placeholder="Example: Build a responsive personal portfolio website using HTML, CSS, and JavaScript with an interactive project filter and contact form..."
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {PROJECT_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setProjectPrompt(preset);
                      setProjectLang(preset.includes('Python') ? 'python' : 'web-playground');
                    }}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 hover:border-blue-500/50 transition-colors"
                  >
                    Preset #{idx + 1}: {preset.slice(0, 34)}...
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={generatingProject || !projectPrompt.trim()}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs disabled:opacity-45 whitespace-nowrap ${primaryBtn}`}
              >
                {generatingProject ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Architecting Files...
                  </>
                ) : (
                  <>
                    <FolderKanban className="w-4 h-4" />
                    Generate Project
                  </>
                )}
              </button>
            </div>

            {projectError && (
              <div className="p-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-400">
                {projectError}
              </div>
            )}
          </form>

          {generatedProject && (
            <div className={`rounded-xl border overflow-hidden ${cardSurface}`}>
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">
                    {generatedProject.files.length} files · {generatedProject.languageId}
                  </p>
                  <h3 className="text-lg font-bold">{generatedProject.projectName}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {generatedProject.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenGeneratedProject(generatedProject)}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs whitespace-nowrap shrink-0 ${primaryBtn}`}
                >
                  <Code2 className="w-4 h-4" />
                  Open Project in Compiler
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 min-h-[380px]">
                {/* File Tree */}
                <div className="border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <p className="text-xs font-semibold text-slate-500">Generated Structure</p>
                  {generatedProject.files.map((file) => {
                    const selected = file.path === activePreviewFile?.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setPreviewFilePath(file.path)}
                        className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                          selected
                            ? isFounder
                              ? 'border-[#D4AF37]/50 bg-[#D4AF37]/10'
                              : 'border-blue-500/50 bg-blue-500/10'
                            : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-mono-code font-semibold">
                          <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{file.path}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {file.responsibility}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Code Preview */}
                <div className="lg:col-span-2 bg-[#070A12] flex flex-col overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300 font-mono-code">
                    <span>{activePreviewFile?.path}</span>
                    {activePreviewFile && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(activePreviewFile.path, activePreviewFile.content)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
                      >
                        {copiedId === activePreviewFile.path ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <pre className="flex-1 p-4 text-xs font-mono-code text-slate-200 overflow-auto max-h-[420px]">
                    {activePreviewFile?.content}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
