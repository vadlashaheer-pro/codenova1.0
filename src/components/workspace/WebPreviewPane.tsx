import React, { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  AlertCircle,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
} from 'lucide-react';
import { ProjectFile } from '../../types/ide';

interface ConsoleMessage {
  id: string;
  level: 'log' | 'warn' | 'error' | 'info';
  text: string;
  timestamp: string;
}

interface WebPreviewPaneProps {
  files: ProjectFile[];
  languageId: string;
  refreshNonce: number;
  onRefresh: () => void;
}

type ViewportSize = 'desktop' | 'tablet' | 'mobile';

function buildIsolatedHtmlDocument(files: ProjectFile[], previewId: string): string {
  const htmlFile =
    files.find((f) => !f.isFolder && f.name.toLowerCase() === 'index.html') ||
    files.find((f) => !f.isFolder && f.name.toLowerCase().endsWith('.html'));
  const cssFiles = files.filter((f) => !f.isFolder && f.name.toLowerCase().endsWith('.css'));
  const jsFiles = files.filter((f) => !f.isFolder && f.name.toLowerCase().endsWith('.js'));

  const baseHtml =
    htmlFile?.content ||
    '<!DOCTYPE html><html><head><meta charset="UTF-8" /></head><body><p style="font-family:system-ui;padding:24px;color:#64748b;">Create an index.html file to preview your web app.</p></body></html>';

  const combinedCss = cssFiles.map((f) => `/* ${f.path} */\n${f.content}`).join('\n');
  const combinedJs = jsFiles.map((f) => `// ${f.path}\n${f.content}`).join('\n');

  const safeStyleClose = combinedCss.replace(/<\/style>/gi, '<\\/style>');
  const safeScriptClose = combinedJs.replace(/<\/script>/gi, '<\\/script>');

  const bridgeScript = `
<script>
(function() {
  const PREVIEW_ID = ${JSON.stringify(previewId)};
  function post(level, args) {
    try {
      const text = Array.from(args).map(function(a) {
        if (a instanceof Error) return a.stack || a.message;
        if (typeof a === 'object' && a !== null) {
          try { return JSON.stringify(a); } catch (e) { return String(a); }
        }
        return String(a);
      }).join(' ');
      window.parent.postMessage({ source: 'codenova-preview', previewId: PREVIEW_ID, level: level, text: text }, '*');
    } catch (e) {}
  }
  ['log', 'warn', 'error', 'info'].forEach(function(fn) {
    const orig = console[fn];
    console[fn] = function() {
      post(fn, arguments);
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(e) {
    post('error', [e.message + (e.lineno ? ' (line ' + e.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', function(e) {
    post('error', ['Unhandled Promise Rejection: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason))]);
  });
})();
</script>`;

  const injectedHead = `${combinedCss ? `<style>${safeStyleClose}</style>` : ''}${bridgeScript}`;
  const injectedBody = combinedJs ? `<script>${safeScriptClose}</script>` : '';

  let doc = baseHtml;
  if (/<\/head>/i.test(doc)) {
    doc = doc.replace(/<\/head>/i, `${injectedHead}\n</head>`);
  } else {
    doc = `${injectedHead}\n${doc}`;
  }

  if (injectedBody) {
    if (/<\/body>/i.test(doc)) {
      doc = doc.replace(/<\/body>/i, `${injectedBody}\n</body>`);
    } else {
      doc = `${doc}\n${injectedBody}`;
    }
  }

  return doc;
}

export function WebPreviewPane({
  files,
  languageId,
  refreshNonce,
  onRefresh,
}: WebPreviewPaneProps) {
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [fullscreen, setFullscreen] = useState(false);
  const [showConsole, setShowConsole] = useState(true);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleMessage[]>([]);

  const previewId = useMemo(() => `pv_${refreshNonce}_${Date.now()}`, [refreshNonce]);

  useEffect(() => {
    setConsoleLogs([]);
  }, [refreshNonce]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'codenova-preview' || data.previewId !== previewId) return;
      setConsoleLogs((prev) => [
        ...prev.slice(-80),
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          level: data.level || 'log',
          text: String(data.text || ''),
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [previewId]);

  const isMarkdown = languageId === 'markdown';
  const markdownContent = useMemo(() => {
    if (!isMarkdown) return '';
    const mdFile = files.find((f) => !f.isFolder && f.name.endsWith('.md')) || files[0];
    return mdFile?.content || '';
  }, [files, isMarkdown]);

  const srcDoc = useMemo(() => {
    if (isMarkdown) return '';
    return buildIsolatedHtmlDocument(files, previewId);
  }, [files, isMarkdown, previewId]);

  const widthStyle =
    viewport === 'mobile' ? '375px' : viewport === 'tablet' ? '768px' : '100%';

  const errorCount = consoleLogs.filter((l) => l.level === 'error').length;

  return (
    <div
      className={`flex flex-col bg-slate-100 dark:bg-[#0B101D] border-l border-slate-200 dark:border-slate-800 ${
        fullscreen ? 'fixed inset-0 z-[70]' : 'h-full w-full'
      }`}
    >
      {/* Preview Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {isMarkdown ? 'Markdown Preview' : 'Live Preview'}
          </span>
          {!isMarkdown && (
            <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              {[
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet (768px)' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile (375px)' },
              ].map((v) => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewport(v.id as ViewportSize)}
                    title={v.label}
                    className={`p-1 rounded transition-colors ${
                      viewport === v.id
                        ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!isMarkdown && (
            <button
              type="button"
              onClick={() => setShowConsole((v) => !v)}
              title="Toggle Preview Console"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                showConsole
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span className="tabular-nums">{consoleLogs.length}</span>
              {errorCount > 0 && <AlertCircle className="w-3 h-3 text-rose-500" />}
            </button>
          )}
          <button
            type="button"
            onClick={onRefresh}
            title="Refresh Preview"
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Rendered Viewport */}
      <div className="flex-1 min-h-0 flex items-stretch justify-center overflow-auto p-2">
        {isMarkdown ? (
          <div className="w-full max-w-3xl mx-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-6 overflow-y-auto text-sm text-slate-800 dark:text-slate-200 space-y-3 prose dark:prose-invert">
            <ReactMarkdown>{markdownContent}</ReactMarkdown>
          </div>
        ) : (
          <div
            style={{ width: widthStyle }}
            className="h-full bg-white rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-150"
          >
            <iframe
              key={previewId}
              title="CodeNova Isolated Web Preview"
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              className="w-full h-full border-0 bg-white"
            />
          </div>
        )}
      </div>

      {/* Isolated Console Output */}
      {!isMarkdown && showConsole && (
        <div className="h-36 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] flex flex-col shrink-0">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>Preview Console</span>
            <button
              type="button"
              onClick={() => setConsoleLogs([])}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono-code text-xs">
            {consoleLogs.length === 0 ? (
              <p className="text-slate-400 text-[11px] px-1">
                console.log and runtime errors from the preview iframe appear here.
              </p>
            ) : (
              consoleLogs.map((entry) => (
                <div
                  key={entry.id}
                  className={`px-2 py-1 rounded flex items-start justify-between gap-2 ${
                    entry.level === 'error'
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-300'
                      : entry.level === 'warn'
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="break-words whitespace-pre-wrap">{entry.text}</span>
                  <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                    {entry.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
