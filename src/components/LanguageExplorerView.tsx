import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Eye,
  ExternalLink,
  Globe,
  Play,
  Search,
  AlertCircle,
  X,
} from 'lucide-react';
import { LANGUAGE_CATEGORIES, LANGUAGE_REGISTRY } from '../data/languages';
import { ExecutionMode, LanguageCategory, LanguageDefinition } from '../types/ide';

interface LanguageExplorerViewProps {
  disabledLanguages: string[];
  onOpenLanguage: (languageId: string) => void;
}

function getStatusMeta(mode: ExecutionMode, isDisabledByAdmin: boolean) {
  if (isDisabledByAdmin) {
    return {
      label: 'Disabled by Admin',
      tone: 'text-rose-600 dark:text-rose-400',
      canRun: false,
    };
  }
  switch (mode) {
    case 'judge0':
      return {
        label: 'Live Compiler Ready',
        tone: 'text-emerald-600 dark:text-emerald-400',
        canRun: true,
      };
    case 'web-preview':
      return {
        label: 'Live Browser Preview',
        tone: 'text-blue-600 dark:text-blue-400',
        canRun: true,
      };
    case 'editor-only':
      return {
        label: 'Editor & Syntax Only',
        tone: 'text-amber-600 dark:text-amber-400',
        canRun: false,
      };
    case 'unavailable':
      return {
        label: 'Runtime Not Configured',
        tone: 'text-slate-500 dark:text-slate-400',
        canRun: false,
      };
  }
}

export function LanguageExplorerView({
  disabledLanguages,
  onOpenLanguage,
}: LanguageExplorerViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<LanguageCategory | 'all'>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'executable' | 'editor-only'>('all');
  const [previewLang, setPreviewLang] = useState<LanguageDefinition | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LANGUAGE_REGISTRY.filter((lang) => {
      if (category !== 'all' && lang.category !== category) return false;
      const isDisabled = disabledLanguages.includes(lang.id);
      const isRunnable =
        !isDisabled && (lang.executionMode === 'judge0' || lang.executionMode === 'web-preview');
      if (availabilityFilter === 'executable' && !isRunnable) return false;
      if (availabilityFilter === 'editor-only' && isRunnable) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.id.toLowerCase().includes(q) ||
        lang.extension.toLowerCase().includes(q) ||
        lang.description.toLowerCase().includes(q) ||
        lang.useCases.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [search, category, availabilityFilter, disabledLanguages]);

  const runnableTotal = useMemo(
    () =>
      LANGUAGE_REGISTRY.filter(
        (l) =>
          !disabledLanguages.includes(l.id) &&
          (l.executionMode === 'judge0' || l.executionMode === 'web-preview')
      ).length,
    [disabledLanguages]
  );

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Programming Language Explorer
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {LANGUAGE_REGISTRY.length} languages registered · {runnableTotal} with live sandboxed execution or browser preview. Unsupported runtimes are clearly marked.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by language, extension, or use case..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
      </div>

      {/* Category & Availability Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0F1524] border border-slate-200 dark:border-slate-800 w-fit">
          {LANGUAGE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0F1524] border border-slate-200 dark:border-slate-800 w-fit">
          {[
            { id: 'all', label: 'All Statuses' },
            { id: 'executable', label: 'Runnable' },
            { id: 'editor-only', label: 'Editor / Unavailable' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setAvailabilityFilter(opt.id as any)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                availabilityFilter === opt.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Language Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No matching languages found
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Try clearing your search or switching category tabs.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((lang) => {
            const isDisabled = disabledLanguages.includes(lang.id);
            const status = getStatusMeta(lang.executionMode, isDisabled);

            return (
              <div
                key={lang.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-5 space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-lg flex items-center justify-center font-mono-code text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: lang.accentColor }}
                      >
                        {lang.shortName}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {lang.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-code truncate">
                          .{lang.extension} · {lang.versions[0]?.label || 'Syntax Mode'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {lang.description}
                  </p>

                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Use cases: {lang.useCases.join(' · ')}
                  </div>

                  <div className={`flex items-center gap-1.5 text-xs font-medium ${status.tone}`}>
                    {lang.executionMode === 'judge0' && !isDisabled && (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    {lang.executionMode === 'web-preview' && !isDisabled && (
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                    )}
                    {(lang.executionMode === 'editor-only' ||
                      lang.executionMode === 'unavailable' ||
                      isDisabled) && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
                    <span>{status.label}</span>
                    {lang.supportsMultiFile && !isDisabled && (
                      <span className="text-slate-400 font-normal">· Multi-file</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setPreviewLang(lang)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Starter Code
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenLanguage(lang.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      status.canRun
                        ? 'bg-blue-600 hover:bg-blue-500 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {status.canRun ? (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Code2 className="w-3.5 h-3.5" />
                    )}
                    Open Compiler
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Starter Code Inspection Modal */}
      {previewLang && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPreviewLang(null)}
        >
          <div
            className="max-w-2xl w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {previewLang.name} Starter — {previewLang.defaultFileName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {previewLang.availabilityNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLang(null)}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Close starter preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-5 text-xs font-mono-code bg-slate-950 text-slate-100 overflow-x-auto max-h-96 leading-relaxed">
              {previewLang.starterCode}
            </pre>
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101D]">
              <a
                href={previewLang.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-500"
              >
                Official Documentation
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  const id = previewLang.id;
                  setPreviewLang(null);
                  onOpenLanguage(id);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Open in Compiler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
