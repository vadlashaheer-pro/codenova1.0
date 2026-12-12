import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  ArrowRightLeft,
  BookOpen,
  Bot,
  Bug,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FolderKanban,
  Info,
  ListOrdered,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { LANGUAGE_REGISTRY } from '../../data/languages';
import {
  GeneratedProjectPayload,
  LanguageDefinition,
  ProjectRecord,
} from '../../types/ide';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  action?: string;
  rawPrompt?: string;
  label?: string;
}

interface NovaAiSidebarProps {
  language: LanguageDefinition;
  activeFileName: string;
  activeCode: string;
  selectedCode: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  executionStatus: string;
  lastErrorOutput: string;
  project: ProjectRecord;
  isFounderEdition?: boolean;
  canUndoAi?: boolean;
  pendingPrompt?: { action: string; prompt?: string; label?: string; nonce: number } | null;
  onPreviewApplyCode: (snippet: string) => void;
  onUndoAiChange?: () => void;
  onOpenGeneratedProject?: (payload: GeneratedProjectPayload) => void;
  onShareProject: () => void;
  onExportZip: () => void;
  onCloseMobile?: () => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hi! I am **Nova AI**. Ask me to generate programs, explain code line by line, debug compiler or runtime errors, optimize logic, convert between languages, or scaffold a multi-file project.',
};

const SUGGESTED_PROMPTS = [
  { label: 'Explain my code', action: 'explain', prompt: 'Explain how my current code works step by step.' },
  { label: 'Find errors in my code', action: 'fix', prompt: 'Analyze my current code and compiler output, find any bugs, and provide the corrected code.' },
  { label: 'Improve my program', action: 'optimize', prompt: 'Improve the clarity, structure, and performance of my program.' },
  { label: 'Generate a program', action: 'generate', prompt: 'Generate a clean, practical example program for the active language.' },
  { label: 'Help me understand this error', action: 'explain-error', prompt: 'Explain the latest error in simple terms and show how to fix it.' },
];

export function NovaAiSidebar({
  language,
  activeFileName,
  activeCode,
  selectedCode,
  stdout,
  stderr,
  compileOutput,
  executionStatus,
  lastErrorOutput,
  project,
  isFounderEdition = false,
  canUndoAi = false,
  pendingPrompt,
  onPreviewApplyCode,
  onUndoAiChange,
  onOpenGeneratedProject,
  onShareProject,
  onExportZip,
  onCloseMobile,
}: NovaAiSidebarProps) {
  const [tab, setTab] = useState<'ai' | 'project-gen' | 'docs' | 'info'>('ai');
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [convertTarget, setConvertTarget] = useState('Python');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastRequest, setLastRequest] = useState<{
    action: string;
    prompt?: string;
    label?: string;
  } | null>(null);

  // Project Generator state
  const [genPrompt, setGenPrompt] = useState('');
  const [genLang, setGenLang] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genResult, setGenResult] = useState<GeneratedProjectPayload | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Always keep fresh workspace context in a ref to prevent stale closures on external triggers
  const latestContextRef = useRef({
    language,
    activeFileName,
    activeCode,
    selectedCode,
    stdout,
    stderr,
    compileOutput,
    executionStatus,
    lastErrorOutput,
    project,
    convertTarget,
  });

  useEffect(() => {
    latestContextRef.current = {
      language,
      activeFileName,
      activeCode,
      selectedCode,
      stdout,
      stderr,
      compileOutput,
      executionStatus,
      lastErrorOutput,
      project,
      convertTarget,
    };
  }, [
    language,
    activeFileName,
    activeCode,
    selectedCode,
    stdout,
    stderr,
    compileOutput,
    executionStatus,
    lastErrorOutput,
    project,
    convertTarget,
  ]);

  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendAssistantRequest = async (
    action: string,
    customPrompt?: string,
    userVisibleLabel?: string,
    isRegenerate = false
  ) => {
    if (loading) return;
    setTab('ai');

    const ctx = latestContextRef.current;
    const displayPrompt = userVisibleLabel || customPrompt || `Run action: ${action}`;

    setLastRequest({ action, prompt: customPrompt, label: displayPrompt });

    const baseHistory = isRegenerate
      ? messagesRef.current.slice(0, -1)
      : [
          ...messagesRef.current,
          {
            id: `u_${Date.now()}`,
            role: 'user' as const,
            content: displayPrompt,
            action,
            rawPrompt: customPrompt,
            label: displayPrompt,
          },
        ];

    setMessages(baseHistory);
    setLoading(true);

    try {
      const response = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          prompt: customPrompt || '',
          code: ctx.activeCode,
          selectedCode: ctx.selectedCode,
          language: ctx.language.name,
          fileName: ctx.activeFileName,
          allFiles: ctx.project.files
            .filter((f) => !f.isFolder)
            .slice(0, 8)
            .map((f) => ({ path: f.path, content: f.content })),
          stdout: ctx.stdout,
          stderr: ctx.stderr,
          compileOutput: ctx.compileOutput,
          executionStatus: ctx.executionStatus,
          errorOutput: ctx.lastErrorOutput,
          targetLanguage: ctx.convertTarget,
          history: baseHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Assistant error (${response.status})`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'No response returned.',
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content: `**Nova AI could not complete that request:** ${err?.message || 'Unable to reach AI backend.'} Please try again.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Triggered externally (e.g. from Output/Problems tab or Toolbar "Fix My Code")
  const lastHandledNonceRef = useRef<number>(0);
  useEffect(() => {
    if (pendingPrompt && pendingPrompt.nonce > 0 && pendingPrompt.nonce !== lastHandledNonceRef.current) {
      lastHandledNonceRef.current = pendingPrompt.nonce;
      void sendAssistantRequest(
        pendingPrompt.action,
        pendingPrompt.prompt,
        pendingPrompt.label || pendingPrompt.prompt || 'Analyze code with Nova AI'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt?.nonce]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    void sendAssistantRequest('chat', trimmed, trimmed);
  };

  const handleGenerateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = genPrompt.trim();
    if (!trimmed || genLoading) return;

    setGenLoading(true);
    setGenError(null);
    setGenResult(null);

    try {
      const response = await fetch('/api/ai/generate-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          languageId: genLang || undefined,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate project.');
      }
      setGenResult(data as GeneratedProjectPayload);
    } catch (err: any) {
      setGenError(err?.message || 'Unable to generate project right now.');
    } finally {
      setGenLoading(false);
    }
  };

  const extractBestCodeBlock = (markdown: string): string | null => {
    const matches = Array.from(markdown.matchAll(/```[a-zA-Z0-9_+-]*\n([\s\S]*?)```/g));
    if (matches.length === 0) return null;
    // Prefer the largest code block (usually the complete updated file)
    let best = matches[0][1];
    for (const m of matches) {
      if (m[1].length >= best.length) {
        best = m[1];
      }
    }
    return best.trimEnd() + '\n';
  };

  const handleCopySnippet = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleClearChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setLastRequest(null);
  };

  const totalLines = project.files.reduce(
    (sum, f) => sum + (f.isFolder ? 0 : f.content.split('\n').length),
    0
  );

  // Edition-aware accent classes
  const surfaceBg = isFounderEdition
    ? 'bg-[#0A0A0D] border-[#D4AF37]/25 text-[#F5EFE0]'
    : 'bg-white dark:bg-[#0F1524] border-slate-200 dark:border-slate-800';
  const borderSubtle = isFounderEdition
    ? 'border-[#D4AF37]/20'
    : 'border-slate-200 dark:border-slate-800';
  const tabActive = isFounderEdition
    ? 'border-[#D4AF37] text-[#E5C158]'
    : 'border-blue-500 text-blue-600 dark:text-blue-400';
  const primaryBtn = isFounderEdition
    ? 'bg-gradient-to-r from-[#C89F2E] to-[#E5C158] hover:brightness-110 text-[#090806] font-semibold'
    : 'bg-blue-600 hover:bg-blue-500 text-white font-medium';
  const userBubble = isFounderEdition
    ? 'bg-gradient-to-r from-[#B88D1E] to-[#D4AF37] text-[#090806] font-medium ml-6'
    : 'bg-blue-600 text-white ml-6';

  return (
    <div className={`h-full flex flex-col border-l ${surfaceBg}`}>
      {/* Right Sidebar Tabs */}
      <div className={`flex items-center justify-between border-b ${borderSubtle} px-2 pt-1.5 gap-1 shrink-0`}>
        <div className="flex items-center gap-0.5 overflow-x-auto">
          {[
            { id: 'ai', label: 'Nova AI', icon: Bot },
            { id: 'project-gen', label: 'Builder', icon: FolderKanban },
            { id: 'docs', label: 'Docs', icon: BookOpen },
            { id: 'info', label: 'Project', icon: Info },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as any)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? tabActive
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 pb-1 shrink-0">
          {tab === 'ai' && messages.length > 1 && (
            <button
              type="button"
              onClick={handleClearChat}
              title="Clear Conversation"
              className="p-1.5 rounded text-slate-400 hover:text-rose-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close AI Panel"
              className="lg:hidden p-1.5 rounded text-slate-400 hover:text-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* NOVA AI CHAT & DEBUG TAB */}
      {tab === 'ai' && (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Quick Action Controls */}
          <div className={`p-2.5 border-b ${borderSubtle} space-y-2 shrink-0`}>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void sendAssistantRequest(
                    'fix',
                    undefined,
                    `Fix My Code (${activeFileName})`
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap ${
                  lastErrorOutput.trim()
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : isFounderEdition
                      ? 'border border-[#D4AF37]/40 bg-[#D4AF37]/12 text-[#E5C158] hover:bg-[#D4AF37]/20'
                      : 'border border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20'
                }`}
              >
                <Wrench className="w-3 h-3" />
                Fix My Code
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void sendAssistantRequest(
                    'explain',
                    undefined,
                    selectedCode.trim()
                      ? `Explain selected ${language.name} snippet`
                      : `Explain ${activeFileName}`
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500/50 transition-colors"
              >
                <Code2 className="w-3 h-3 text-blue-500" />
                {selectedCode.trim() ? 'Explain Selection' : 'Explain'}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void sendAssistantRequest(
                    'explain-lines',
                    undefined,
                    `Explain ${activeFileName} line by line`
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500/50 transition-colors"
              >
                <ListOrdered className="w-3 h-3 text-purple-400" />
                Line-by-Line
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void sendAssistantRequest('optimize', undefined, `Optimize ${activeFileName}`)
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500/50 transition-colors"
              >
                <Wand2 className="w-3 h-3 text-emerald-500" />
                Optimize
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void sendAssistantRequest('comment', undefined, `Add comments to ${activeFileName}`)
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500/50 transition-colors"
              >
                <MessageSquarePlus className="w-3 h-3 text-indigo-400" />
                Comments
              </button>

              {canUndoAi && onUndoAiChange && (
                <button
                  type="button"
                  onClick={onUndoAiChange}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-500/40 bg-amber-500/10 text-[11px] font-medium text-amber-500 hover:bg-amber-500/20 transition-colors"
                >
                  <Undo2 className="w-3 h-3" />
                  Undo AI
                </button>
              )}
            </div>

            {/* Convert Language Bar */}
            <div className="flex items-center gap-1.5">
              <select
                value={convertTarget}
                onChange={(e) => setConvertTarget(e.target.value)}
                aria-label="Target conversion language"
                className="flex-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-700 dark:text-slate-200"
              >
                {LANGUAGE_REGISTRY.filter((l) => l.executionMode === 'judge0').map((l) => (
                  <option key={l.id} value={l.name}>
                    Convert to {l.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  void sendAssistantRequest(
                    'convert',
                    undefined,
                    `Convert ${activeFileName} to ${convertTarget}`
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-medium hover:bg-slate-800 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                <ArrowRightLeft className="w-3 h-3" />
                Convert
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((msg, index) => {
              const snippet = msg.role === 'assistant' ? extractBestCodeBlock(msg.content) : null;
              const isLatestAssistant =
                msg.role === 'assistant' && index === messages.length - 1 && index > 0;

              return (
                <div
                  key={msg.id}
                  className={`rounded-lg p-3 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? userBubble
                      : isFounderEdition
                        ? 'bg-[#111116] border border-[#D4AF37]/20 text-[#EFE7D4] mr-2'
                        : 'bg-slate-50 dark:bg-[#0B101D] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-2'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div className="space-y-2 break-words [&_pre]:bg-[#050811] [&_pre]:text-slate-100 [&_pre]:p-2.5 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_pre]:text-[11px] [&_code]:font-mono-code [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>

                      {(snippet || isLatestAssistant) && (
                        <div className={`flex flex-wrap items-center gap-1.5 pt-2 border-t ${borderSubtle}`}>
                          {snippet && (
                            <>
                              <button
                                type="button"
                                onClick={() => onPreviewApplyCode(snippet)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] transition-all ${primaryBtn}`}
                              >
                                <FileCode2 className="w-3 h-3" />
                                Preview &amp; Apply
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleCopySnippet(msg.id, snippet)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:border-slate-500"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-500" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    Copy Code
                                  </>
                                )}
                              </button>
                            </>
                          )}
                          {isLatestAssistant && lastRequest && !loading && (
                            <button
                              type="button"
                              onClick={() =>
                                void sendAssistantRequest(
                                  lastRequest.action,
                                  lastRequest.prompt,
                                  lastRequest.label,
                                  true
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-200"
                            >
                              <RefreshCw className="w-3 h-3" />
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

            {/* Suggested Prompts on Fresh Chat */}
            {messages.length === 1 && !loading && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Suggested Prompts
                </p>
                <div className="flex flex-col gap-1.5">
                  {SUGGESTED_PROMPTS.map((sp) => (
                    <button
                      key={sp.label}
                      type="button"
                      onClick={() => void sendAssistantRequest(sp.action, sp.prompt, sp.label)}
                      className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                        isFounderEdition
                          ? 'border-[#D4AF37]/20 bg-[#111116] text-[#DFD4B8] hover:border-[#D4AF37]/50'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101D] text-slate-700 dark:text-slate-300 hover:border-blue-500/50'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2 py-1">
                <Loader2
                  className={`w-3.5 h-3.5 animate-spin ${
                    isFounderEdition ? 'text-[#E5C158]' : 'text-blue-500'
                  }`}
                />
                <span>Nova AI is analyzing your code...</span>
              </div>
            )}
          </div>

          {/* Prompt Input */}
          <form
            onSubmit={handleSubmit}
            className={`p-2.5 border-t ${borderSubtle} space-y-1.5 shrink-0`}
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Nova AI to write, fix, or explain code..."
                className={`flex-1 px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-2 ${
                  isFounderEdition
                    ? 'border-[#D4AF37]/25 bg-[#070709] text-[#F5EFE0] placeholder:text-[#7E745E] focus:ring-[#D4AF37]/35'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:ring-blue-500/50'
                }`}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className={`p-2 rounded-lg disabled:opacity-40 transition-all ${primaryBtn}`}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[10px] text-slate-500 leading-tight">
              AI suggestions are advisory and separate from sandboxed execution.
            </p>
          </form>
        </div>
      )}

      {/* MULTI-FILE PROJECT GENERATOR TAB */}
      {tab === 'project-gen' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4 text-xs">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Sparkles className={`w-4 h-4 ${isFounderEdition ? 'text-[#E5C158]' : 'text-blue-500'}`} />
              AI Project Generator
            </h3>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Describe a multi-file website or application. Nova AI will architect all files and let you launch them directly in the workspace.
            </p>
          </div>

          <form onSubmit={(e) => void handleGenerateProject(e)} className="space-y-2.5">
            <textarea
              rows={3}
              value={genPrompt}
              onChange={(e) => setGenPrompt(e.target.value)}
              placeholder="e.g. Build a modern responsive calculator web app with dark styling and keyboard support"
              className={`w-full p-2.5 rounded-lg border text-xs resize-none focus:outline-none focus:ring-2 ${
                isFounderEdition
                  ? 'border-[#D4AF37]/25 bg-[#070709] text-[#F5EFE0] focus:ring-[#D4AF37]/35'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-blue-500/50'
              }`}
            />

            <select
              value={genLang}
              onChange={(e) => setGenLang(e.target.value)}
              aria-label="Preferred project language"
              className={`w-full px-2.5 py-2 rounded-lg border text-xs ${
                isFounderEdition
                  ? 'border-[#D4AF37]/25 bg-[#070709] text-[#F5EFE0]'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              <option value="">Auto-detect best runtime</option>
              <option value="web-playground">Web Playground (HTML + CSS + JS)</option>
              <option value="python">Python 3 (Multi-File)</option>
              <option value="javascript">JavaScript (Node.js)</option>
              <option value="cpp">C++ (Multi-File)</option>
              <option value="java">Java (Multi-File)</option>
              <option value="go">Go</option>
              <option value="rust">Rust</option>
            </select>

            <button
              type="submit"
              disabled={genLoading || !genPrompt.trim()}
              className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs disabled:opacity-45 ${primaryBtn}`}
            >
              {genLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Generating Multi-File Project...
                </>
              ) : (
                <>
                  <FolderKanban className="w-3.5 h-3.5" />
                  Generate Project Files
                </>
              )}
            </button>
          </form>

          {genError && (
            <div className="p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400">
              {genError}
            </div>
          )}

          {genResult && (
            <div className={`rounded-xl border ${borderSubtle} p-3 space-y-3`}>
              <div>
                <p className="font-semibold text-sm">{genResult.projectName}</p>
                <p className="text-slate-400 mt-0.5 leading-relaxed">{genResult.summary}</p>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-slate-400">
                  Generated Files ({genResult.files.length})
                </p>
                {genResult.files.map((f) => (
                  <div
                    key={f.path}
                    className={`px-2.5 py-1.5 rounded-md border ${borderSubtle} space-y-0.5`}
                  >
                    <p className="font-mono-code font-medium">{f.path}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {f.responsibility}
                    </p>
                  </div>
                ))}
              </div>
              {onOpenGeneratedProject && (
                <button
                  type="button"
                  onClick={() => onOpenGeneratedProject(genResult)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs ${primaryBtn}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Open Generated Project in Editor
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* DOCS TAB */}
      {tab === 'docs' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold">{language.name} Reference</h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              {language.description}
            </p>
          </div>

          <div className={`space-y-1.5 pt-3 border-t ${borderSubtle}`}>
            <p className="font-semibold">Execution Status</p>
            <p className="text-slate-600 dark:text-slate-400">{language.availabilityNote}</p>
            {language.versions.length > 0 && (
              <p className="text-slate-500 font-mono-code">
                Versions: {language.versions.map((v) => v.label).join(' · ')}
              </p>
            )}
          </div>

          <div className={`space-y-1.5 pt-3 border-t ${borderSubtle}`}>
            <p className="font-semibold">Common Use Cases</p>
            <p className="text-slate-600 dark:text-slate-400">{language.useCases.join(' · ')}</p>
          </div>

          <div className={`pt-3 border-t ${borderSubtle}`}>
            <a
              href={language.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 font-medium hover:underline ${
                isFounderEdition ? 'text-[#E5C158]' : 'text-blue-600 dark:text-blue-400'
              }`}
            >
              Open Official {language.name} Documentation
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* PROJECT INFO TAB */}
      {tab === 'info' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">{project.name}</h3>
            <p className="text-slate-500 dark:text-slate-400">
              {project.description || 'No project description set.'}
            </p>
          </div>

          <dl className={`grid grid-cols-2 gap-y-2.5 pt-3 border-t ${borderSubtle}`}>
            <dt className="text-slate-500">Language</dt>
            <dd className="text-right font-medium">{language.name}</dd>
            <dt className="text-slate-500">Folder</dt>
            <dd className="text-right font-medium">{project.folder}</dd>
            <dt className="text-slate-500">Visibility</dt>
            <dd className="text-right capitalize font-medium">{project.visibility}</dd>
            <dt className="text-slate-500">Files</dt>
            <dd className="text-right font-mono-code tabular-nums">
              {project.files.filter((f) => !f.isFolder).length}
            </dd>
            <dt className="text-slate-500">Total Lines</dt>
            <dd className="text-right font-mono-code tabular-nums">{totalLines}</dd>
            <dt className="text-slate-500">Test Cases</dt>
            <dd className="text-right font-mono-code tabular-nums">{project.testCases.length}</dd>
          </dl>

          <div className={`flex flex-col gap-2 pt-3 border-t ${borderSubtle}`}>
            <button
              type="button"
              onClick={onShareProject}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:border-blue-500 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Sharing &amp; Visibility
            </button>
            <button
              type="button"
              onClick={onExportZip}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:border-blue-500 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export Project as ZIP
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
