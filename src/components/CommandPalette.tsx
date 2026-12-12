import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Code2,
  FolderCode,
  Layers,
  Moon,
  Play,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { LANGUAGE_REGISTRY } from '../data/languages';
import { PROJECT_TEMPLATES } from '../data/templates';
import { TUTORIAL_LESSONS } from '../data/tutorials';
import { ProjectRecord, ProjectTemplate, TutorialLesson } from '../types/ide';

interface CommandItem {
  id: string;
  group: 'Action' | 'Language' | 'Project' | 'Template' | 'Tutorial';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  projects: ProjectRecord[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenLanguage: (languageId: string) => void;
  onOpenProject: (project: ProjectRecord) => void;
  onCreateFromTemplate: (tpl: ProjectTemplate) => void;
  onTryLesson: (lesson: TutorialLesson) => void;
  onOpenSettings: () => void;
  onRunActiveCode?: () => void;
}

export function CommandPalette({
  open,
  onClose,
  projects,
  theme,
  onToggleTheme,
  onOpenLanguage,
  onOpenProject,
  onCreateFromTemplate,
  onTryLesson,
  onOpenSettings,
  onRunActiveCode,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];

    if (onRunActiveCode) {
      items.push({
        id: 'act-run',
        group: 'Action',
        title: 'Run Active Program',
        subtitle: 'Shortcut: Ctrl + Enter',
        onSelect: () => {
          onClose();
          onRunActiveCode();
        },
      });
    }

    items.push(
      {
        id: 'act-theme',
        group: 'Action',
        title: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: 'Toggle workspace color theme',
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-settings',
        group: 'Action',
        title: 'Open Workspace Settings',
        subtitle: 'Editor font size, theme, minimap, and keybindings',
        onSelect: () => {
          onClose();
          onOpenSettings();
        },
      }
    );

    projects.forEach((p) => {
      items.push({
        id: `proj-${p.id}`,
        group: 'Project',
        title: p.name,
        subtitle: `${p.folder} · ${p.files.length} files`,
        onSelect: () => {
          onClose();
          onOpenProject(p);
        },
      });
    });

    LANGUAGE_REGISTRY.forEach((lang) => {
      items.push({
        id: `lang-${lang.id}`,
        group: 'Language',
        title: `New ${lang.name} Workspace`,
        subtitle: `.${lang.extension} · ${lang.versions[0]?.label || lang.executionMode}`,
        onSelect: () => {
          onClose();
          onOpenLanguage(lang.id);
        },
      });
    });

    PROJECT_TEMPLATES.forEach((tpl) => {
      items.push({
        id: `tpl-${tpl.id}`,
        group: 'Template',
        title: tpl.name,
        subtitle: `${tpl.category} · ${tpl.description}`,
        onSelect: () => {
          onClose();
          onCreateFromTemplate(tpl);
        },
      });
    });

    TUTORIAL_LESSONS.forEach((lesson) => {
      items.push({
        id: `tut-${lesson.id}`,
        group: 'Tutorial',
        title: lesson.title,
        subtitle: `${lesson.level} · ${lesson.duration}`,
        onSelect: () => {
          onClose();
          onTryLesson(lesson);
        },
      });
    });

    return items;
  }, [
    projects,
    theme,
    onClose,
    onToggleTheme,
    onOpenSettings,
    onOpenProject,
    onOpenLanguage,
    onCreateFromTemplate,
    onTryLesson,
    onRunActiveCode,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [allItems, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].onSelect();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center bg-black/60 pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="max-w-xl w-full rounded-xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#0F1524] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search languages, projects, templates, tutorials, or commands..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching commands or resources.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                onMouseEnter={() => setSelectedIndex(idx)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                  idx === selectedIndex
                    ? 'bg-blue-50 dark:bg-blue-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.group === 'Action' &&
                    (item.id === 'act-theme' ? (
                      theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                      ) : (
                        <Moon className="w-4 h-4 text-blue-500 shrink-0" />
                      )
                    ) : item.id === 'act-settings' ? (
                      <Settings className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <Play className="w-4 h-4 text-blue-500 shrink-0" />
                    ))}
                  {item.group === 'Language' && (
                    <Code2 className="w-4 h-4 text-blue-500 shrink-0" />
                  )}
                  {item.group === 'Project' && (
                    <FolderCode className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                  {item.group === 'Template' && (
                    <Layers className="w-4 h-4 text-indigo-500 shrink-0" />
                  )}
                  {item.group === 'Tutorial' && (
                    <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{item.group}</span>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101D] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Use Arrow keys to navigate · Enter to select</span>
          <span className="font-mono-code">Esc to close</span>
        </div>
      </div>
    </div>
  );
}
