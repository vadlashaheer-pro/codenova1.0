import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FlaskConical,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ExecutionResult,
  ParsedDiagnostic,
  TestCase,
  TestCaseResult,
} from '../../types/ide';

export type BottomTab = 'output' | 'stdin' | 'tests' | 'problems';

interface BottomPanelProps {
  activeTab: BottomTab;
  onChangeTab: (tab: BottomTab) => void;
  running: boolean;
  runningTests: boolean;
  result: ExecutionResult | null;
  executionError: string | null;
  stdin: string;
  onChangeStdin: (value: string) => void;
  sampleStdin?: string;
  testCases: TestCase[];
  testResults: TestCaseResult[];
  canExecuteJudge0: boolean;
  onChangeTestCases: (cases: TestCase[]) => void;
  onRunAllTests: () => void;
  onRerun: () => void;
  onClearOutput: () => void;
  onJumpToLine: (line: number, column: number) => void;
  onExplainErrorWithAi: (errorText: string) => void;
}

export function BottomPanel({
  activeTab,
  onChangeTab,
  running,
  runningTests,
  result,
  executionError,
  stdin,
  onChangeStdin,
  sampleStdin,
  testCases,
  testResults,
  canExecuteJudge0,
  onChangeTestCases,
  onRunAllTests,
  onRerun,
  onClearOutput,
  onJumpToLine,
  onExplainErrorWithAi,
}: BottomPanelProps) {
  const [copied, setCopied] = useState(false);

  const diagnostics: ParsedDiagnostic[] = result?.diagnostics || [];

  const combinedOutputText = [
    result?.compileOutput ? `[Compiler Output]\n${result.compileOutput}` : '',
    result?.stdout ? `[Standard Output]\n${result.stdout}` : '',
    result?.stderr ? `[Standard Error]\n${result.stderr}` : '',
    executionError ? `[Error]\n${executionError}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const handleCopyOutput = async () => {
    if (!combinedOutputText) return;
    try {
      await navigator.clipboard.writeText(combinedOutputText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleDownloadOutput = () => {
    if (!combinedOutputText) return;
    const blob = new Blob([combinedOutputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codenova-output-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const addTestCase = () => {
    if (testCases.length >= 15) return;
    onChangeTestCases([
      ...testCases,
      {
        id: `tc_${Date.now()}`,
        name: `Test Case ${testCases.length + 1}`,
        stdin: '',
        expectedOutput: '',
      },
    ]);
  };

  const updateTestCase = (id: string, patch: Partial<TestCase>) => {
    onChangeTestCases(testCases.map((tc) => (tc.id === id ? { ...tc, ...patch } : tc)));
  };

  const removeTestCase = (id: string) => {
    onChangeTestCases(testCases.filter((tc) => tc.id !== id));
  };

  const passedTests = testResults.filter((r) => r.passed).length;

  return (
    <div className="h-full flex flex-col bg-white dark:bg-[#0F1524] border-t border-slate-200 dark:border-slate-800">
      {/* Bottom Tab Header */}
      <div className="flex items-center justify-between gap-2 px-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'output', label: 'Output', icon: Terminal },
            { id: 'stdin', label: 'Input (stdin)', icon: Terminal },
            {
              id: 'tests',
              label: `Test Runner (${testCases.length})`,
              icon: FlaskConical,
            },
            {
              id: 'problems',
              label: `Problems (${diagnostics.length})`,
              icon: AlertTriangle,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id as BottomTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Contextual Actions */}
        {activeTab === 'output' && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onRerun}
              disabled={running || !canExecuteJudge0}
              title="Rerun Program"
              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleCopyOutput()}
              disabled={!combinedOutputText}
              title="Copy Output"
              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-40"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleDownloadOutput}
              disabled={!combinedOutputText}
              title="Download Output"
              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClearOutput}
              title="Clear Output"
              className="p-1.5 rounded text-slate-500 hover:text-rose-500"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* OUTPUT TAB */}
      {activeTab === 'output' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          {running ? (
            <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 py-4">
              <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
              <span>Compiling and running in sandboxed execution container...</span>
            </div>
          ) : executionError ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-rose-600 dark:text-rose-400 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <XCircle className="w-4 h-4" />
                  Execution Request Error
                </span>
              </div>
              <pre className="p-3 rounded-lg bg-rose-950/20 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-mono-code whitespace-pre-wrap">
                {executionError}
              </pre>
            </div>
          ) : !result ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 py-4">
              Click <strong className="text-slate-700 dark:text-slate-200">Run</strong> (or press{' '}
              <kbd className="font-mono-code text-slate-700 dark:text-slate-300">Ctrl + Enter</kbd>) to
              compile and execute your program. Real stdout, stderr, compiler diagnostics, duration, and memory metrics will appear here.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Execution Metadata Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  {result.success ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      {result.status}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400">
                      <XCircle className="w-4 h-4" />
                      {result.status}
                    </span>
                  )}
                  <span className="text-slate-400">·</span>
                  <span className="font-mono-code tabular-nums text-slate-600 dark:text-slate-300">
                    {result.timeMs} ms
                  </span>
                  {result.memoryKb > 0 && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono-code tabular-nums text-slate-600 dark:text-slate-300">
                        {(result.memoryKb / 1024).toFixed(2)} MB
                      </span>
                    </>
                  )}
                  {result.multiFileUsed && (
                    <>
                      <span className="text-slate-400">·</span>
                      <span className="text-blue-600 dark:text-blue-400 font-medium">
                        Multi-file bundle
                      </span>
                    </>
                  )}
                </div>

                {(!result.success || result.stderr || result.compileOutput) && (
                  <button
                    type="button"
                    onClick={() =>
                      onExplainErrorWithAi(result.compileOutput || result.stderr || result.message)
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[11px] font-semibold hover:bg-blue-500/20"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    Explain Error with Nova AI
                  </button>
                )}
              </div>

              {result.compileOutput && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    Compilation Messages
                  </p>
                  <pre className="p-3 rounded-lg bg-slate-950 text-amber-200 text-xs font-mono-code overflow-x-auto whitespace-pre-wrap">
                    {result.compileOutput}
                  </pre>
                </div>
              )}

              <div className="space-y-1">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Standard Output
                </p>
                <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono-code overflow-x-auto whitespace-pre-wrap min-h-[48px]">
                  {result.stdout || '(No standard output)'}
                </pre>
              </div>

              {result.stderr && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    Standard Error
                  </p>
                  <pre className="p-3 rounded-lg bg-slate-950 text-rose-300 text-xs font-mono-code overflow-x-auto whitespace-pre-wrap">
                    {result.stderr}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* STDIN TAB */}
      {activeTab === 'stdin' && (
        <div className="flex-1 min-h-0 flex flex-col p-3.5 gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              Provide standard input (stdin) passed to your program before clicking Run.
            </span>
            <div className="flex items-center gap-2">
              {sampleStdin && (
                <button
                  type="button"
                  onClick={() => onChangeStdin(sampleStdin)}
                  className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                >
                  Load Sample Input
                </button>
              )}
              {stdin && (
                <button
                  type="button"
                  onClick={() => onChangeStdin('')}
                  className="text-slate-500 hover:text-rose-500"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <textarea
            value={stdin}
            onChange={(e) => onChangeStdin(e.target.value)}
            placeholder="Enter lines of input here..."
            className="flex-1 w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] text-xs font-mono-code text-slate-900 dark:text-slate-100 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
      )}

      {/* TEST RUNNER TAB */}
      {activeTab === 'tests' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101D] shrink-0">
            <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              {testResults.length > 0
                ? `${passedTests} / ${testResults.length} test cases passed`
                : 'Define expected outputs and verify your program automatically.'}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addTestCase}
                disabled={testCases.length >= 15}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Case
              </button>
              <button
                type="button"
                onClick={onRunAllTests}
                disabled={runningTests || !canExecuteJudge0 || testCases.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold"
              >
                {runningTests ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                Run All Tests
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {testCases.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                No test cases yet. Click Add Case to create automated input/output assertions.
              </p>
            ) : (
              testCases.map((tc) => {
                const res = testResults.find((r) => r.id === tc.id);
                return (
                  <div
                    key={tc.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101D] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={tc.name}
                        onChange={(e) => updateTestCase(tc.id, { name: e.target.value })}
                        className="bg-transparent text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none border-b border-transparent focus:border-blue-500"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        {res && (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                              res.passed
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {res.passed ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            {res.passed ? 'Passed' : 'Failed'} · {res.timeMs} ms
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeTestCase(tc.id)}
                          className="p-1 text-slate-400 hover:text-rose-500"
                          aria-label="Remove test case"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Input (stdin)</label>
                        <textarea
                          rows={2}
                          value={tc.stdin}
                          onChange={(e) => updateTestCase(tc.id, { stdin: e.target.value })}
                          className="w-full p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090D16] text-xs font-mono-code text-slate-900 dark:text-slate-100 resize-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">
                          Expected Output
                        </label>
                        <textarea
                          rows={2}
                          value={tc.expectedOutput}
                          onChange={(e) =>
                            updateTestCase(tc.id, { expectedOutput: e.target.value })
                          }
                          className="w-full p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090D16] text-xs font-mono-code text-slate-900 dark:text-slate-100 resize-none"
                        />
                      </div>
                    </div>

                    {res && !res.passed && (
                      <div className="pt-1 text-xs font-mono-code space-y-1">
                        <p className="text-[11px] font-sans text-rose-500 font-medium">
                          Actual Output ({res.status}):
                        </p>
                        <pre className="p-2 rounded bg-slate-950 text-rose-200 overflow-x-auto whitespace-pre-wrap">
                          {res.actualOutput || res.stderr || res.compileOutput || '(Empty)'}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PROBLEMS TAB */}
      {activeTab === 'problems' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1.5">
          {diagnostics.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 p-2">
              No compiler or runtime diagnostics detected in the latest run.
            </p>
          ) : (
            diagnostics.map((diag, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onJumpToLine(diag.line, diag.column)}
                  className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                >
                  <AlertTriangle
                    className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                      diag.severity === 'warning' ? 'text-amber-500' : 'text-rose-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-slate-900 dark:text-slate-100 font-mono-code break-words">
                      {diag.message}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Line {diag.line}, Column {diag.column}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onExplainErrorWithAi(`Line ${diag.line}: ${diag.message}`)}
                  className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                >
                  Ask Nova AI
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
