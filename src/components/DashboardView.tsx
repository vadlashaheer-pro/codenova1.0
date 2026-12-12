import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bot,
  Clock,
  Code2,
  Crown,
  FolderCode,
  Globe,
  Play,
  Plus,
  Search,
  Star,
  Terminal,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LANGUAGE_REGISTRY, getLanguageById } from '../data/languages';
import { PROJECT_TEMPLATES } from '../data/templates';
import {
  AppView,
  ExecutionHistoryRecord,
  ExperienceEdition,
  FounderDedication,
  ProjectRecord,
  ProjectTemplate,
} from '../types/ide';

interface DashboardViewProps {
  edition: ExperienceEdition;
  founderDedication?: FounderDedication | null;
  projects: ProjectRecord[];
  history: ExecutionHistoryRecord[];
  loadingData: boolean;
  onOpenCompiler: (languageId?: string) => void;
  onOpenProject: (project: ProjectRecord) => void;
  onCreateFromTemplate: (template: ProjectTemplate) => void;
  onToggleFavorite: (project: ProjectRecord) => void;
  onNavigate: (view: AppView) => void;
  onOpenCommandPalette: () => void;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function DashboardView({
  edition,
  founderDedication,
  projects,
  history,
  loadingData,
  onOpenCompiler,
  onOpenProject,
  onCreateFromTemplate,
  onToggleFavorite,
  onNavigate,
  onOpenCommandPalette,
}: DashboardViewProps) {
  const isFounder = edition === 'founder';
  const { profile, preferences, isGuest, signInWithGoogle } = useAuth();

  const executableCount = useMemo(
    () => LANGUAGE_REGISTRY.filter((l) => l.executionMode === 'judge0' || l.executionMode === 'web-preview').length,
    []
  );

  const recentLanguages = useMemo(() => {
    const ids = preferences.recentLanguages.length
      ? preferences.recentLanguages
      : ['python', 'javascript', 'cpp', 'web-playground'];
    return ids.slice(0, 6).map((id) => getLanguageById(id));
  }, [preferences.recentLanguages]);

  const favoriteProjects = useMemo(
    () => projects.filter((p) => p.isFavorite).slice(0, 4),
    [projects]
  );

  const recentProjects = useMemo(() => projects.slice(0, 6), [projects]);

  const successRate = useMemo(() => {
    if (history.length === 0) return null;
    const ok = history.filter((h) => h.success).length;
    return Math.round((ok / history.length) * 100);
  }, [history]);

  const greetingName = profile?.displayName?.split(' ')[0] || 'Developer';

  const cardSurface = isFounder
    ? 'border-[#D4AF37]/25 bg-[#0C0C10]'
    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524]';

  const accentLink = isFounder
    ? 'text-[#E5C158] hover:underline'
    : 'text-blue-600 dark:text-blue-400 hover:underline';

  const primaryCta = isFounder
    ? 'bg-gradient-to-r from-[#C89F2E] via-[#E5C158] to-[#B88D1E] hover:brightness-110 text-[#090806]'
    : 'bg-blue-600 hover:bg-blue-500 text-white';

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-10">
      {/* Exclusive Founder Dedication Card (ONLY rendered in Founder Edition) */}
      {isFounder && founderDedication && (
        <section className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-r from-[#0C0B08] via-[#12100B] to-[#0A0A0D] p-6 sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E5C158]/80 to-transparent"
          />
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.26em] text-[#E5C158]">
                <Crown className="w-4 h-4 text-[#D4AF37]" />
                <span>CODENOVA · EXCLUSIVE EDITION</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide bg-gradient-to-r from-[#FFF3C4] via-[#E5C158] to-[#C89F2E] bg-clip-text text-transparent">
                Dedicated to {founderDedication.name} — {founderDedication.title}
              </h1>
              <p className="text-sm text-[#DDD3BC] leading-relaxed">
                {founderDedication.message}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('ai-assistant')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#E5C158] text-xs font-semibold hover:bg-[#D4AF37]/20 transition-colors whitespace-nowrap"
              >
                <Bot className="w-4 h-4" />
                Nova AI Studio
              </button>
              <button
                type="button"
                onClick={() => onOpenCompiler()}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider shadow-lg shadow-[#D4AF37]/15 transition-all whitespace-nowrap ${primaryCta}`}
              >
                <Play className="w-4 h-4 fill-current" />
                Open Compiler
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Welcome Hero Row */}
      <section
        className={`flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b ${
          isFounder ? 'border-[#D4AF37]/20' : 'border-slate-200 dark:border-slate-800/90'
        }`}
      >
        <div className="space-y-2.5 max-w-2xl">
          <p
            className={`text-xs font-medium ${
              isFounder ? 'text-[#E5C158]' : 'text-blue-600 dark:text-blue-400'
            }`}
          >
            {isFounder
              ? 'Exclusive Obsidian & Gold Workspace · Multi-Language Cloud IDE'
              : 'Your ideas. Your code. Your creation.'}
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            {isFounder ? 'Exclusive Coding Studio' : `Welcome back, ${greetingName}`}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Write, compile, test, and organize multi-file software projects across {executableCount} live
            sandboxed runtimes, an isolated Web Playground, and Nova AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${cardSurface}`}
          >
            <Search className="w-4 h-4 text-slate-400" />
            <span>Search</span>
            <kbd className="text-[11px] font-mono-code text-slate-400 ml-1">Ctrl K</kbd>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('ai-assistant')}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${cardSurface}`}
          >
            <Bot className={`w-4 h-4 ${isFounder ? 'text-[#E5C158]' : 'text-purple-500'}`} />
            <span>AI Assistant</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenCompiler('web-playground')}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${cardSurface}`}
          >
            <Globe className={`w-4 h-4 ${isFounder ? 'text-[#D4AF37]' : 'text-blue-500'}`} />
            <span>Web Playground</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenCompiler()}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition-all whitespace-nowrap shrink-0 ${primaryCta}`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Open Compiler</span>
          </button>
        </div>
      </section>

      {/* Guest Cloud Sync Notice */}
      {isGuest && (
        <section className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 rounded-xl border ${cardSurface}`}>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">Guest Workspace Active</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Projects and execution history are saved locally in this browser. Sign in with Google to sync projects to the cloud, share links, and track learning progress.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className={`px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 ${
              isFounder
                ? 'bg-[#E5C158] text-[#090806]'
                : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
            }`}
          >
            Sign In with Google
          </button>
        </section>
      )}

      {/* Workspace Summary Strip (Real Counts Only) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-xl border p-4 ${cardSurface}`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Saved Projects</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums">{projects.length}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {favoriteProjects.length} favorited
          </p>
        </div>
        <div className={`rounded-xl border p-4 ${cardSurface}`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Executable Runtimes</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums">{executableCount}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {LANGUAGE_REGISTRY.length} total registered
          </p>
        </div>
        <div className={`rounded-xl border p-4 ${cardSurface}`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Recent Executions</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums">{history.length}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {successRate !== null ? `${successRate}% passed` : 'Run code to record'}
          </p>
        </div>
        <div className={`rounded-xl border p-4 ${cardSurface}`}>
          <p className="text-xs text-slate-500 dark:text-slate-400">Quick Templates</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums">{PROJECT_TEMPLATES.length}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Multi-file &amp; Web ready
          </p>
        </div>
      </section>

      {/* Recently Used Languages */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Start Coding by Language
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Launch a preconfigured workspace with syntax highlighting and live execution
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('languages')}
            className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${accentLink}`}
          >
            <span>Explore all {LANGUAGE_REGISTRY.length} languages</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {recentLanguages.map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => onOpenCompiler(lang.id)}
              className={`group text-left rounded-xl border p-4 transition-colors ${cardSurface} ${
                isFounder ? 'hover:border-[#D4AF37]/70' : 'hover:border-blue-500/60'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className="font-mono-code text-xs font-semibold px-2 py-1 rounded-md text-white"
                  style={{ backgroundColor: lang.accentColor }}
                >
                  {lang.shortName}
                </span>
                <ArrowRight
                  className={`w-3.5 h-3.5 text-slate-400 transition-colors ${
                    isFounder ? 'group-hover:text-[#E5C158]' : 'group-hover:text-blue-500'
                  }`}
                />
              </div>
              <p className="text-sm font-semibold truncate">{lang.name}</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {lang.versions[0]?.label || 'Editor mode'}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Projects & Activity Two-Column Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Projects (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Recent Projects
            </h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
              >
                View Library
              </button>
              <button
                type="button"
                onClick={() => onOpenCompiler()}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Project</span>
              </button>
            </div>
          </div>

          {loadingData ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] animate-pulse"
                />
              ))}
            </div>
          ) : recentProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-8 text-center space-y-3">
              <FolderCode className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  No saved projects yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Start from scratch in the compiler or launch one of the multi-file starter templates below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenCompiler('python')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Create First Project
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] divide-y divide-slate-200 dark:divide-slate-800/80 overflow-hidden">
              {recentProjects.map((project) => {
                const lang = getLanguageById(project.languageId);
                return (
                  <div
                    key={project.id}
                    className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenProject(project)}
                      className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                    >
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-mono-code text-[11px] font-bold text-white shrink-0"
                        style={{ backgroundColor: lang.accentColor }}
                      >
                        {lang.shortName}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {project.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {lang.name} · {project.files.length}{' '}
                          {project.files.length === 1 ? 'file' : 'files'} · {project.folder} ·{' '}
                          {formatRelativeTime(project.updatedAt)}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(project)}
                        aria-label={project.isFavorite ? 'Remove favorite' : 'Add favorite'}
                        className={`p-1.5 rounded-md transition-colors ${
                          project.isFavorite
                            ? 'text-amber-500 hover:bg-amber-500/10'
                            : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                        }`}
                      >
                        <Star className={`w-4 h-4 ${project.isFavorite ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProject(project)}
                        className="px-3 py-1.5 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-blue-500/60 transition-colors whitespace-nowrap"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Favorites Row if any */}
          {favoriteProjects.length > 0 && (
            <div className="pt-2 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Starred Workspaces
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {favoriteProjects.map((project) => {
                  const lang = getLanguageById(project.languageId);
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => onOpenProject(project)}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] px-4 py-3 text-left hover:border-blue-500/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {project.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {lang.name} · {project.files.length} files
                        </p>
                      </div>
                      <Star className="w-4 h-4 text-amber-500 fill-current shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Coding Activity (1 col) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Coding Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Full History
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] divide-y divide-slate-200 dark:divide-slate-800/80 overflow-hidden">
            {history.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <Terminal className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  No runs recorded yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Execute any program in the compiler to see duration, memory, and status logs here.
                </p>
              </div>
            ) : (
              history.slice(0, 6).map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {item.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.projectName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.languageName} · {item.status}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono-code tabular-nums text-slate-700 dark:text-slate-300">
                      {item.timeMs} ms
                    </p>
                    <p className="text-[11px] text-slate-400 flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Quick-Start Templates */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Quick-Start Templates
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Launch multi-file starters, web playgrounds, SQL analytics schemas, and algorithm suites
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROJECT_TEMPLATES.map((tpl) => {
            const lang = getLanguageById(tpl.languageId);
            return (
              <div
                key={tpl.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-5 space-y-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {tpl.category} · {lang.name} · {tpl.files.length}{' '}
                    {tpl.files.length === 1 ? 'file' : 'files'}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <span className="text-xs font-mono-code text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                    {tpl.files.map((f) => f.name).join(', ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onCreateFromTemplate(tpl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    Use Template
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
