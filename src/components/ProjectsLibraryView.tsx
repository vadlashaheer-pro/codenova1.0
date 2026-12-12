import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Folder,
  FolderPlus,
  Globe,
  Lock,
  Play,
  Plus,
  Search,
  Share2,
  Star,
  Trash2,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import { getLanguageById } from '../data/languages';
import { exportProjectAsZip } from '../lib/projectService';
import { ProjectRecord } from '../types/ide';

interface ProjectsLibraryViewProps {
  projects: ProjectRecord[];
  onOpenProject: (project: ProjectRecord) => void;
  onCreateNew: (folder?: string) => void;
  onDuplicateProject: (project: ProjectRecord) => void;
  onDeleteProject: (projectId: string) => void;
  onRenameProject: (project: ProjectRecord, newName: string, newFolder: string) => void;
  onToggleFavorite: (project: ProjectRecord) => void;
  onShareProject: (project: ProjectRecord) => void;
}

export function ProjectsLibraryView({
  projects,
  onOpenProject,
  onCreateNew,
  onDuplicateProject,
  onDeleteProject,
  onRenameProject,
  onToggleFavorite,
  onShareProject,
}: ProjectsLibraryViewProps) {
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editFolder, setEditFolder] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const folders = useMemo(() => {
    const set = new Set<string>(['General']);
    projects.forEach((p) => {
      if (p.folder) set.add(p.folder);
    });
    return ['All', ...Array.from(set).sort()];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (onlyFavorites && !p.isFavorite) return false;
      if (selectedFolder !== 'All' && p.folder !== selectedFolder) return false;
      if (!q) return true;
      const lang = getLanguageById(p.languageId);
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.folder.toLowerCase().includes(q) ||
        lang.name.toLowerCase().includes(q)
      );
    });
  }, [projects, search, selectedFolder, onlyFavorites]);

  const startEdit = (p: ProjectRecord) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditFolder(p.folder || 'General');
  };

  const commitEdit = (p: ProjectRecord) => {
    const trimmedName = editName.trim();
    if (trimmedName) {
      onRenameProject(p, trimmedName, editFolder.trim() || 'General');
    }
    setEditingId(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Project Library
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Organize, duplicate, share, and export your saved multi-file programs.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onCreateNew(selectedFolder === 'All' ? 'General' : selectedFolder)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0F1524] border border-slate-200 dark:border-slate-800">
          {folders.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setSelectedFolder(folder)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedFolder === folder
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {folder !== 'All' && <Folder className="w-3 h-3" />}
              <span>{folder}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              onlyFavorites
                ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] text-slate-600 dark:text-slate-300'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
            Favorites
          </button>

          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>
        </div>
      </div>

      {/* Table / List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#0F1524] p-12 text-center space-y-3">
          <FolderPlus className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            No projects match your filters
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create a new project or adjust your folder and search filters.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Language</th>
                <th className="py-3 px-4">Folder</th>
                <th className="py-3 px-4">Visibility</th>
                <th className="py-3 px-4 text-right">Files</th>
                <th className="py-3 px-4 text-right">Updated</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-sm">
              {filtered.map((project) => {
                const lang = getLanguageById(project.languageId);
                const isEditing = editingId === project.id;
                const isConfirmDelete = confirmDeleteId === project.id;

                return (
                  <tr
                    key={project.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="px-2 py-1 text-xs rounded border border-blue-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-40"
                            autoFocus
                          />
                          <input
                            type="text"
                            value={editFolder}
                            onChange={(e) => setEditFolder(e.target.value)}
                            placeholder="Folder"
                            className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-28"
                          />
                          <button
                            type="button"
                            onClick={() => commitEdit(project)}
                            className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded"
                            aria-label="Confirm rename"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1 text-slate-400 hover:text-slate-200 rounded"
                            aria-label="Cancel rename"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenProject(project)}
                          className="text-left group"
                        >
                          <p className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-500 transition-colors">
                            {project.name}
                          </p>
                          {project.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                              {project.description}
                            </p>
                          )}
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {lang.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {project.folder}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        {project.visibility === 'private' ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Globe className="w-3 h-3 text-blue-500" />
                        )}
                        <span className="capitalize">{project.visibility}</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-code tabular-nums text-right text-slate-600 dark:text-slate-400">
                      {project.files.length}
                    </td>
                    <td className="py-3 px-4 text-xs tabular-nums text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {isConfirmDelete ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(project.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-medium hover:bg-rose-500"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenProject(project)}
                            title="Open in Compiler"
                            className="p-1.5 rounded text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(project)}
                            title="Favorite"
                            className={`p-1.5 rounded ${
                              project.isFavorite
                                ? 'text-amber-500 hover:bg-amber-500/10'
                                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${project.isFavorite ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(project)}
                            title="Rename / Move Folder"
                            className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(project)}
                            title="Duplicate Project"
                            className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onShareProject(project)}
                            title="Share Settings"
                            className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void exportProjectAsZip(project)}
                            title="Download ZIP"
                            className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(project.id)}
                            title="Delete Project"
                            className="p-1.5 rounded text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
