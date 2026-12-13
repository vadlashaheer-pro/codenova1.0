import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor, { OnMount, BeforeMount } from '@monaco-editor/react';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  Code2,
  Copy,
  Crown,
  Download,
  Edit3,
  Eraser,
  FileCode2,
  FileDown,
  FilePlus,
  Folder,
  FolderPlus,
  Globe,
  Loader2,
  Maximize2,
  Minimize2,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Play,
  Save,
  Search,
  Settings,
  Share2,
  Square,
  Trash2,
  Undo2,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  LANGUAGE_CATEGORIES,
  LANGUAGE_REGISTRY,
  getLanguageById,
  getMonacoLanguageForFile,
} from '../data/languages';
import { exportProjectAsZip } from '../lib/projectService';
import {
  ExecutionHistoryRecord,
  ExecutionResult,
  ExperienceEdition,
  FounderDedication,
  GeneratedProjectPayload,
  ProjectFile,
  ProjectRecord,
  TestCase,
  TestCaseResult,
} from '../types/ide';
import { BottomPanel, BottomTab } from './workspace/BottomPanel';
import { CodeDiffModal } from './workspace/CodeDiffModal';
import { NovaAiSidebar } from './workspace/NovaAiSidebar';
import { WebPreviewPane } from './workspace/WebPreviewPane';

interface WorkspaceViewProps {
  project: ProjectRecord;
  edition: ExperienceEdition;
  founderDedication?: FounderDedication | null;
  isReadOnlyShared: boolean;
  disabledLanguages: string[];
  initialStdin?: string;
  onBack: () => void;
  onSaveProject: (updated: ProjectRecord) => Promise<ProjectRecord | null>;
  onForkSharedProject: (project: ProjectRecord) => Promise<void>;
  onRecordExecution: (record: Omit<ExecutionHistoryRecord, 'id' | 'ownerId' | 'createdAt'>) => void;
  onOpenShareModal: (project: ProjectRecord) => void;
  onOpenSettings: () => void;
  onProjectMutatedLocally: (updated: ProjectRecord) => void;
  onOpenGeneratedProject: (payload: GeneratedProjectPayload) => void;
}

export function WorkspaceView({
  project,
  edition,
  founderDedication,
  isReadOnlyShared,
  disabledLanguages,
  initialStdin = '',
  onBack,
  onSaveProject,
  onForkSharedProject,
  onRecordExecution,
  onOpenShareModal,
  onOpenSettings,
  onProjectMutatedLocally,
  onOpenGeneratedProject,
}: WorkspaceViewProps) {
  const isFounder = edition === 'founder';
  const { preferences, recordRecentLanguage } = useAuth();
  const { notify } = useToast();

  // Editable local draft state
  const [draft, setDraft] = useState<ProjectRecord>(project);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Active file & tabs
  const firstCodeFile = useMemo(
    () => draft.files.find((f) => !f.isFolder) || draft.files[0],
    [draft.files]
  );
  const [openTabIds, setOpenTabIds] = useState<string[]>(() =>
    firstCodeFile ? [firstCodeFile.id] : []
  );
  const [activeFileId, setActiveFileId] = useState<string>(() => firstCodeFile?.id || '');

  // Reset workspace when switching projects
  useEffect(() => {
    setDraft(project);
    setHasUnsaved(false);
    const first = project.files.find((f) => !f.isFolder) || project.files[0];
    setOpenTabIds(first ? [first.id] : []);
    setActiveFileId(first?.id || '');
    setExecResult(null);
    setExecError(null);
    setTestResults([]);
    setStdin(initialStdin || getLanguageById(project.languageId).sampleStdin || '');
    setPreviewNonce((n) => n + 1);
  }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Explorer state
  const [fileSearch, setFileSearch] = useState('');
  const [creatingKind, setCreatingKind] = useState<'file' | 'folder' | null>(null);
  const [newEntryName, setNewEntryName] = useState('');
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  // Panel visibility & drag-resizable sizes
  const [showExplorer, setShowExplorer] = useState(true);
  const [showBottom, setShowBottom] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [showWebPreview, setShowWebPreview] = useState(() =>
    ['web-playground', 'html', 'markdown'].includes(project.languageId)
  );
  const [fullscreenIde, setFullscreenIde] = useState(false);

  const [leftWidth, setLeftWidth] = useState(230);
  const [rightWidth, setRightWidth] = useState(330);
  const [bottomHeight, setBottomHeight] = useState(235);

  // Execution & Test Runner state
  const [bottomTab, setBottomTab] = useState<BottomTab>('output');
  const [stdin, setStdin] = useState<string>(
    initialStdin || getLanguageById(project.languageId).sampleStdin || ''
  );
  const [running, setRunning] = useState(false);
  const [runningTests, setRunningTests] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  const [execError, setExecError] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestCaseResult[]>([]);
  const [previewNonce, setPreviewNonce] = useState(1);

  // Editor refs, selection, AI diff & undo stack
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [selectedCode, setSelectedCode] = useState('');
  const [copiedFile, setCopiedFile] = useState(false);
  const [aiUndoStack, setAiUndoStack] = useState<{ fileId: string; previousContent: string }[]>([]);
  const [pendingAiDiff, setPendingAiDiff] = useState<{
    fileId: string;
    fileName: string;
    originalCode: string;
    proposedCode: string;
  } | null>(null);
  const [aiPendingPrompt, setAiPendingPrompt] = useState<{
    action: string;
    prompt?: string;
    label?: string;
    nonce: number;
  } | null>(null);

  const language = useMemo(() => getLanguageById(draft.languageId), [draft.languageId]);
  const isDisabledByAdmin = disabledLanguages.includes(language.id);
  const isWebPreviewLang =
    language.executionMode === 'web-preview' || draft.isWebProject;
  const canExecuteJudge0 = !isDisabledByAdmin && language.executionMode === 'judge0';
  const canRun = !isDisabledByAdmin && (canExecuteJudge0 || isWebPreviewLang);

  const activeFile = useMemo(
    () =>
      draft.files.find((f) => f.id === activeFileId) ||
      draft.files.find((f) => !f.isFolder) ||
      draft.files[0],
    [draft.files, activeFileId]
  );

  // Sync Monaco markers when diagnostics change
  useEffect(() => {
    const monaco = monacoRef.current;
    const editor = editorRef.current;
    if (!monaco || !editor) return;
    const model = editor.getModel();
    if (!model) return;

    const markers = (execResult?.diagnostics || []).map((d) => ({
      startLineNumber: Math.max(1, d.line),
      startColumn: Math.max(1, d.column),
      endLineNumber: Math.max(1, d.line),
      endColumn: Math.max(2, d.column + 12),
      message: d.message,
      severity:
        d.severity === 'warning'
          ? monaco.MarkerSeverity.Warning
          : monaco.MarkerSeverity.Error,
    }));

    monaco.editor.setModelMarkers(model, 'codenova-compiler', markers);
  }, [execResult, activeFileId]);

  const mutateDraft = useCallback(
    (updater: (prev: ProjectRecord) => ProjectRecord) => {
      setDraft((prev) => {
        const next = updater(prev);
        onProjectMutatedLocally(next);
        return next;
      });
      setHasUnsaved(true);
    },
    [onProjectMutatedLocally]
  );

  // Save handler
  const handleSave = useCallback(async () => {
    if (isReadOnlyShared) {
      notify('Shared projects are read-only. Click Fork to save your own copy.', 'info');
      return;
    }
    setSaving(true);
    try {
      const saved = await onSaveProject(draft);
      if (saved) {
        setDraft(saved);
        setHasUnsaved(false);
        notify('Project saved.', 'success');
      }
    } catch (err: any) {
      notify(err?.message || 'Unable to save project.', 'error');
    } finally {
      setSaving(false);
    }
  }, [draft, isReadOnlyShared, onSaveProject, notify]);

  // Language switcher
  const handleLanguageChange = (newLangId: string) => {
    const nextLang = getLanguageById(newLangId);
    recordRecentLanguage(newLangId);
    const isWeb = nextLang.executionMode === 'web-preview';

    let nextFiles: ProjectFile[];
    if (newLangId === 'web-playground') {
      nextFiles = [
        {
          id: `f_${Date.now()}_1`,
          path: 'index.html',
          name: 'index.html',
          content: nextLang.starterCode,
        },
        {
          id: `f_${Date.now()}_2`,
          path: 'style.css',
          name: 'style.css',
          content: `body {\n  font-family: system-ui, sans-serif;\n  background: #0b1120;\n  color: #f1f5f9;\n  padding: 2rem;\n}\n.card {\n  max-width: 520px;\n  margin: 0 auto;\n  background: #111827;\n  border: 1px solid #1e293b;\n  border-radius: 12px;\n  padding: 1.5rem;\n}\n.eyebrow { color: #60a5fa; font-size: 0.78rem; font-weight: 600; }\n.subtitle { color: #94a3b8; line-height: 1.5; }\n.counter-row { display: flex; align-items: center; gap: 1rem; margin-top: 1.25rem; }\nbutton { background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: 0.45rem 1rem; font-weight: 600; cursor: pointer; }\n`,
        },
        {
          id: `f_${Date.now()}_3`,
          path: 'script.js',
          name: 'script.js',
          content: `let count = 0;\nconst valueEl = document.getElementById('countValue');\ndocument.getElementById('incBtn')?.addEventListener('click', () => {\n  count += 1;\n  valueEl.textContent = String(count);\n  console.log('Incremented:', count);\n});\ndocument.getElementById('decBtn')?.addEventListener('click', () => {\n  count -= 1;\n  valueEl.textContent = String(count);\n  console.log('Decremented:', count);\n});\n`,
        },
      ];
    } else {
      nextFiles = [
        {
          id: `f_${Date.now()}_0`,
          path: nextLang.defaultFileName,
          name: nextLang.defaultFileName,
          content: nextLang.starterCode,
        },
      ];
    }

    mutateDraft((prev) => ({
      ...prev,
      languageId: nextLang.id,
      versionId: nextLang.defaultVersionId,
      isWebProject: isWeb,
      files: nextFiles,
    }));
    setOpenTabIds([nextFiles[0].id]);
    setActiveFileId(nextFiles[0].id);
    setExecResult(null);
    setExecError(null);
    setTestResults([]);
    setStdin(nextLang.sampleStdin || '');
    setShowWebPreview(isWeb);
    setPreviewNonce((n) => n + 1);
  };

  // Real Code Execution via /api/execute (or isolated live preview refresh for Web)
  const handleRun = useCallback(async () => {
    if (!canRun) {
      notify(
        isDisabledByAdmin
          ? `${language.name} execution is currently disabled by an administrator.`
          : language.availabilityNote,
        'error'
      );
      return;
    }

    if (isWebPreviewLang) {
      setShowWebPreview(true);
      setPreviewNonce((n) => n + 1);
      notify('Live preview refreshed.', 'success');
      return;
    }

    if (running) return;
    setRunning(true);
    setShowBottom(true);
    setBottomTab('output');
    setExecError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    const codeFiles = draft.files.filter((f) => !f.isFolder);
    const entryFile = activeFile?.path || codeFiles[0]?.path || language.defaultFileName;
    const sourceCode = activeFile?.content || '';
    const versionId = draft.versionId || language.defaultVersionId;

    try {
      const response = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          judge0LanguageId: versionId,
          languageKey: language.id,
          sourceCode,
          stdin,
          files:
            language.supportsMultiFile && codeFiles.length > 1
              ? codeFiles.map((f) => ({ path: f.path, content: f.content }))
              : undefined,
          entryFile,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        throw new Error(data?.error || `Execution failed with HTTP ${response.status}`);
      }

      const result = data as ExecutionResult;
      setExecResult(result);

      if (result.diagnostics.length > 0 && !result.success) {
        notify(`${result.status}: ${result.diagnostics[0].message}`, 'error');
      }

      const summary = result.success
        ? (result.stdout.split('\n')[0] || 'Execution succeeded').slice(0, 160)
        : (result.compileOutput || result.stderr || result.status).split('\n')[0].slice(0, 160);

      onRecordExecution({
        projectId: draft.id,
        projectName: draft.name,
        languageId: language.id,
        languageName:
          language.versions.find((v) => v.id === versionId)?.label || language.name,
        status: result.status,
        success: result.success,
        timeMs: result.timeMs,
        memoryKb: result.memoryKb,
        summary,
        codeSnapshot: sourceCode,
        stdin,
        stdout: result.stdout,
        stderr: result.compileOutput ? `${result.compileOutput}\n${result.stderr}` : result.stderr,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setExecError('Execution stopped by user.');
        notify('Execution aborted.', 'info');
      } else {
        const msg = err?.message || 'Unable to reach execution backend.';
        setExecError(msg);
        notify(msg, 'error');
      }
    } finally {
      abortRef.current = null;
      setRunning(false);
    }
  }, [
    canRun,
    isDisabledByAdmin,
    language,
    isWebPreviewLang,
    running,
    draft,
    activeFile,
    stdin,
    notify,
    onRecordExecution,
  ]);

  const handleStop = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  };

  // Batch Test Runner
  const handleRunAllTests = async () => {
    if (!canExecuteJudge0 || draft.testCases.length === 0 || runningTests) return;
    setRunningTests(true);
    setShowBottom(true);
    setBottomTab('tests');

    const codeFiles = draft.files.filter((f) => !f.isFolder);
    const entryFile = activeFile?.path || codeFiles[0]?.path || language.defaultFileName;
    const versionId = draft.versionId || language.defaultVersionId;

    try {
      const response = await fetch('/api/execute/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          judge0LanguageId: versionId,
          languageKey: language.id,
          sourceCode: activeFile?.content || '',
          files:
            language.supportsMultiFile && codeFiles.length > 1
              ? codeFiles.map((f) => ({ path: f.path, content: f.content }))
              : undefined,
          entryFile,
          testCases: draft.testCases,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        throw new Error(data?.error || `Batch test run failed (HTTP ${response.status}).`);
      }
      setTestResults(data.results || []);
      notify(
        `Test Runner: ${data.passedCount}/${data.total} test cases passed.`,
        data.passedCount === data.total ? 'success' : 'error'
      );
    } catch (err: any) {
      notify(err?.message || 'Test execution failed.', 'error');
    } finally {
      setRunningTests(false);
    }
  };

  // Keyboard shortcuts (Ctrl+Enter to Run, Ctrl+S to Save)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void handleRun();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRun, handleSave]);

  // File Explorer operations
  const handleCreateEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newEntryName.trim().replace(/^\/+/, '');
    if (!raw || raw.includes('..') || !/^[a-zA-Z0-9._\-/]+$/.test(raw)) {
      notify('Use letters, numbers, dots, underscores, hyphens, or slashes for paths.', 'error');
      return;
    }
    if (draft.files.some((f) => f.path === raw)) {
      notify('A file or folder with that path already exists.', 'error');
      return;
    }
    if (draft.files.length >= 30) {
      notify('Maximum 30 files per project.', 'error');
      return;
    }

    const parts = raw.split('/');
    const name = parts[parts.length - 1];
    const newEntry: ProjectFile = {
      id: `f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      path: raw,
      name,
      content: '',
      isFolder: creatingKind === 'folder',
    };

    mutateDraft((prev) => ({
      ...prev,
      files: [...prev.files, newEntry],
    }));

    if (!newEntry.isFolder) {
      setOpenTabIds((prev) => [...prev, newEntry.id]);
      setActiveFileId(newEntry.id);
    }
    setNewEntryName('');
    setCreatingKind(null);
  };

  const handleRenameFile = (file: ProjectFile) => {
    const raw = renameText.trim().replace(/^\/+/, '');
    if (!raw || raw.includes('..') || !/^[a-zA-Z0-9._\-/]+$/.test(raw)) {
      setRenamingFileId(null);
      return;
    }
    const name = raw.split('/').pop() || raw;
    mutateDraft((prev) => ({
      ...prev,
      files: prev.files.map((f) => (f.id === file.id ? { ...f, path: raw, name } : f)),
    }));
    setRenamingFileId(null);
  };

  const handleDeleteFile = (file: ProjectFile) => {
    const nonFolders = draft.files.filter((f) => !f.isFolder);
    if (!file.isFolder && nonFolders.length <= 1) {
      notify('A project must contain at least one source file.', 'error');
      return;
    }
    const remaining = draft.files.filter((f) => f.id !== file.id);
    mutateDraft((prev) => ({ ...prev, files: remaining }));
    const nextTabs = openTabIds.filter((id) => id !== file.id);
    if (activeFileId === file.id) {
      const fallback = remaining.find((f) => !f.isFolder);
      setActiveFileId(fallback?.id || '');
      setOpenTabIds(nextTabs.length > 0 ? nextTabs : fallback ? [fallback.id] : []);
    } else {
      setOpenTabIds(nextTabs);
    }
  };

  const openFileTab = (file: ProjectFile) => {
    if (file.isFolder) return;
    if (!openTabIds.includes(file.id)) {
      setOpenTabIds((prev) => [...prev, file.id]);
    }
    setActiveFileId(file.id);
  };

  const closeTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = openTabIds.filter((t) => t !== id);
    setOpenTabIds(next);
    if (activeFileId === id) {
      setActiveFileId(next[next.length - 1] || '');
    }
  };

  // Drag resize handlers
  const startResizeLeft = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = leftWidth;
    const onMove = (ev: MouseEvent) => {
      setLeftWidth(Math.min(380, Math.max(170, startW + (ev.clientX - startX))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResizeRight = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = rightWidth;
    const onMove = (ev: MouseEvent) => {
      setRightWidth(Math.min(500, Math.max(260, startW - (ev.clientX - startX))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResizeBottom = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = bottomHeight;
    const onMove = (ev: MouseEvent) => {
      setBottomHeight(Math.min(480, Math.max(130, startH - (ev.clientY - startY))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Monaco mount hooks (Normal Dark + Exclusive Founder Gold theme)
  const handleBeforeMount: BeforeMount = (monaco) => {
    monaco.editor.defineTheme('codenova-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '64748B', fontStyle: 'italic' },
        { token: 'keyword', foreground: '60A5FA' },
        { token: 'string', foreground: '34D399' },
        { token: 'number', foreground: 'FBBF24' },
        { token: 'type', foreground: 'A78BFA' },
      ],
      colors: {
        'editor.background': '#0B101D',
        'editor.foreground': '#E2E8F0',
        'editorLineNumber.foreground': '#475569',
        'editorLineNumber.activeForeground': '#94A3B8',
        'editor.lineHighlightBackground': '#131B2E',
        'editor.selectionBackground': '#2563EB44',
        'editorCursor.foreground': '#60A5FA',
        'editorIndentGuide.background1': '#1E293B',
      },
    });

    monaco.editor.defineTheme('codenova-founder-gold', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '786E56', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'E5C158', fontStyle: 'bold' },
        { token: 'string', foreground: 'A3E6B8' },
        { token: 'number', foreground: 'F5B971' },
        { token: 'type', foreground: 'F3D77A' },
        { token: 'identifier', foreground: 'F5EFE0' },
      ],
      colors: {
        'editor.background': '#070709',
        'editor.foreground': '#F3EAD6',
        'editorLineNumber.foreground': '#5A5039',
        'editorLineNumber.activeForeground': '#E5C158',
        'editor.lineHighlightBackground': '#12110E',
        'editor.selectionBackground': '#D4AF3738',
        'editorCursor.foreground': '#E5C158',
        'editorIndentGuide.background1': '#242017',
      },
    });
  };

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    editor.onDidChangeCursorSelection(() => {
      const model = editor.getModel();
      const selection = editor.getSelection();
      if (model && selection && !selection.isEmpty()) {
        setSelectedCode(model.getValueInRange(selection));
      } else {
        setSelectedCode('');
      }
    });
  };

  const handleFormatCode = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleCopyActiveFile = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedFile(true);
      notify(`Copied ${activeFile.name} to clipboard.`, 'success');
      window.setTimeout(() => setCopiedFile(false), 1800);
    } catch {
      notify('Unable to access clipboard.', 'error');
    }
  };

  const handleDownloadActiveFile = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Downloaded ${activeFile.name}.`, 'success');
  };

  const handleClearActiveFile = () => {
    if (!activeFile || isReadOnlyShared || !activeFile.content.trim()) return;
    setAiUndoStack((prev) => [...prev.slice(-9), { fileId: activeFile.id, previousContent: activeFile.content }]);
    mutateDraft((prev) => ({
      ...prev,
      files: prev.files.map((f) => (f.id === activeFile.id ? { ...f, content: '' } : f)),
    }));
    notify(`Cleared ${activeFile.name}. Click Undo to restore.`, 'info');
  };

  const handleJumpToLine = (line: number, column: number) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.revealLineInCenter(line);
    editor.setPosition({ lineNumber: line, column });
    editor.focus();
  };

  const handlePreviewApplyAiCode = (snippet: string) => {
    if (!activeFile) return;
    if (isReadOnlyShared) {
      notify('Fork this shared project first to apply AI edits.', 'info');
      return;
    }
    setPendingAiDiff({
      fileId: activeFile.id,
      fileName: activeFile.name,
      originalCode: activeFile.content,
      proposedCode: snippet,
    });
  };

  const handleConfirmAiDiff = () => {
    if (!pendingAiDiff) return;
    setAiUndoStack((prev) => [
      ...prev.slice(-9),
      { fileId: pendingAiDiff.fileId, previousContent: pendingAiDiff.originalCode },
    ]);
    mutateDraft((prev) => ({
      ...prev,
      files: prev.files.map((f) =>
        f.id === pendingAiDiff.fileId ? { ...f, content: pendingAiDiff.proposedCode } : f
      ),
    }));
    notify(`Applied Nova AI changes to ${pendingAiDiff.fileName}.`, 'success');
    setPendingAiDiff(null);
  };

  const handleUndoAiChange = () => {
    if (aiUndoStack.length === 0) return;
    const last = aiUndoStack[aiUndoStack.length - 1];
    setAiUndoStack((prev) => prev.slice(0, -1));
    mutateDraft((prev) => ({
      ...prev,
      files: prev.files.map((f) =>
        f.id === last.fileId ? { ...f, content: last.previousContent } : f
      ),
    }));
    notify('Restored previous file state.', 'info');
  };

  const filteredFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    return draft.files
      .filter((f) => !q || f.path.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.isFolder && !b.isFolder) return -1;
        if (!a.isFolder && b.isFolder) return 1;
        return a.path.localeCompare(b.path);
      });
  }, [draft.files, fileSearch]);

  const lastErrorOutput = [execResult?.compileOutput, execResult?.stderr, execError]
    .filter(Boolean)
    .join('\n');

  const resolvedEditorTheme = isFounder
    ? 'codenova-founder-gold'
    : preferences.theme === 'light' && preferences.editorTheme === 'codenova-dark'
      ? 'light'
      : preferences.editorTheme;

  return (
    <div
      className={`flex flex-col ${
        isFounder
          ? 'bg-[#050507] text-[#F5EFE0]'
          : 'bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100'
      } ${fullscreenIde ? 'fixed inset-0 z-[65]' : 'h-screen w-screen overflow-hidden'}`}
    >
      {/* IDE TOP TOOLBAR */}
      <header
        className={`h-12 px-3 border-b flex items-center justify-between gap-2 shrink-0 overflow-x-auto ${
          isFounder
            ? 'border-[#D4AF37]/25 bg-[#0A0A0D]'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524]'
        }`}
      >
        {/* Left: Back + Brand + Project Name */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onBack}
            title="Back to Dashboard"
            className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              isFounder
                ? 'text-[#E5C158] hover:bg-[#D4AF37]/10'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isFounder && <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />}
            <span className="font-display font-bold tracking-tight">CodeNova</span>
          </button>

          <span className="text-slate-400 dark:text-slate-700">/</span>

          <input
            type="text"
            value={draft.name}
            disabled={isReadOnlyShared}
            onChange={(e) =>
              mutateDraft((prev) => ({ ...prev, name: e.target.value.slice(0, 120) }))
            }
            aria-label="Project Name"
            className={`bg-transparent text-xs sm:text-sm font-semibold px-1.5 py-1 rounded border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:outline-none w-32 sm:w-44 truncate ${
              isFounder
                ? 'text-[#F5EFE0] focus:border-[#D4AF37]'
                : 'text-slate-900 dark:text-slate-100 focus:border-blue-500'
            }`}
          />

          {hasUnsaved && !isReadOnlyShared && (
            <span className="text-[11px] text-amber-500 whitespace-nowrap">Unsaved</span>
          )}
        </div>

        {/* Center: Language + Version Selector + Run / Stop + Fix My Code */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={draft.languageId}
            disabled={isReadOnlyShared}
            onChange={(e) => handleLanguageChange(e.target.value)}
            aria-label="Programming Language"
            className={`px-2.5 py-1.5 rounded-md border text-xs font-medium max-w-[155px] ${
              isFounder
                ? 'border-[#D4AF37]/30 bg-[#121216] text-[#F5EFE0]'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100'
            }`}
          >
            {LANGUAGE_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
              <optgroup key={cat.id} label={cat.label}>
                {LANGUAGE_REGISTRY.filter((l) => l.category === cat.id).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                    {l.executionMode === 'unavailable' || l.executionMode === 'editor-only'
                      ? ' (No Run)'
                      : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          {language.versions.length > 0 && (
            <select
              value={draft.versionId || language.defaultVersionId}
              disabled={isReadOnlyShared}
              onChange={(e) =>
                mutateDraft((prev) => ({ ...prev, versionId: Number(e.target.value) }))
              }
              aria-label="Language Version"
              className={`hidden md:block px-2.5 py-1.5 rounded-md border text-xs max-w-[165px] ${
                isFounder
                  ? 'border-[#D4AF37]/30 bg-[#121216] text-[#D8C9A6]'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}
            >
              {language.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          )}

          {running ? (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={!canRun}
              title={
                canRun
                  ? isWebPreviewLang
                    ? 'Refresh Live Preview (Ctrl+Enter)'
                    : 'Compile & Run Code (Ctrl+Enter)'
                  : language.availabilityNote
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold transition-all whitespace-nowrap ${
                isFounder
                  ? 'bg-gradient-to-r from-[#C89F2E] to-[#E5C158] hover:brightness-110 text-[#090806]'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {isWebPreviewLang ? 'Preview' : 'Run'}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowRight(true);
              setAiPendingPrompt({
                action: 'fix',
                label: `Fix My Code (${activeFile?.name || language.defaultFileName})`,
                nonce: Date.now(),
              });
            }}
            title="Analyze code & compiler output with Nova AI"
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
              isFounder
                ? 'border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#E5C158] hover:bg-[#D4AF37]/20'
                : 'border-purple-500/35 bg-purple-500/10 text-purple-600 dark:text-purple-300 hover:bg-purple-500/20'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Fix My Code
          </button>
        </div>

        {/* Right: Save, File Actions, Panel Toggles, Settings */}
        <div className="flex items-center gap-1 shrink-0">
          {aiUndoStack.length > 0 && (
            <button
              type="button"
              onClick={handleUndoAiChange}
              title="Undo Last AI / Clear Change"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-500 text-xs font-medium hover:bg-amber-500/20 whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Undo</span>
            </button>
          )}

          {isReadOnlyShared ? (
            draft.allowFork && (
              <button
                type="button"
                onClick={() => void onForkSharedProject(draft)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                Fork Copy
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              title="Save Project (Ctrl+S)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap ${
                isFounder
                  ? 'border-[#D4AF37]/30 text-[#E5C158] hover:border-[#D4AF37]'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500'
              }`}
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Save</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => void handleCopyActiveFile()}
            title="Copy Active File Code"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {copiedFile ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadActiveFile}
            title="Download Active File"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FileDown className="w-4 h-4" />
          </button>

          {!isReadOnlyShared && (
            <button
              type="button"
              onClick={handleClearActiveFile}
              title="Clear Active Editor"
              className="p-1.5 rounded-md text-slate-500 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Eraser className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenShareModal(draft)}
            title="Share Project"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => void exportProjectAsZip(draft)}
            title="Download Project ZIP"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleFormatCode}
            title="Format Active File"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Wand2 className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

          <button
            type="button"
            onClick={() => setShowExplorer((v) => !v)}
            title="Toggle File Explorer"
            className={`p-1.5 rounded-md ${
              showExplorer
                ? isFounder
                  ? 'bg-[#D4AF37]/15 text-[#E5C158]'
                  : 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowBottom((v) => !v)}
            title="Toggle Output & Test Panel"
            className={`p-1.5 rounded-md ${
              showBottom
                ? isFounder
                  ? 'bg-[#D4AF37]/15 text-[#E5C158]'
                  : 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <PanelBottom className="w-4 h-4" />
          </button>

          {isWebPreviewLang && (
            <button
              type="button"
              onClick={() => setShowWebPreview((v) => !v)}
              title="Toggle Live Preview"
              className={`p-1.5 rounded-md ${
                showWebPreview
                  ? isFounder
                    ? 'bg-[#D4AF37]/15 text-[#E5C158]'
                    : 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Globe className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowRight((v) => !v)}
            title="Toggle Nova AI & Docs Panel"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium ${
              showRight
                ? isFounder
                  ? 'bg-[#D4AF37]/15 text-[#E5C158]'
                  : 'bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span className="hidden md:inline">AI</span>
          </button>

          <button
            type="button"
            onClick={() => setFullscreenIde((v) => !v)}
            title={fullscreenIde ? 'Exit Fullscreen' : 'Fullscreen Workspace'}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {fullscreenIde ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            title="Editor Settings"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Subtle Founder Dedication Strip inside Compiler */}
      {isFounder && founderDedication && (
        <div className="px-4 py-1 border-b border-[#D4AF37]/20 bg-[#08080A] text-[11px] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[#E5C158] font-medium tracking-[0.16em] uppercase truncate">
            DEDICATED TO {founderDedication.name} — {founderDedication.title}
          </span>
          <span className="hidden sm:inline text-[#8E7F5A] whitespace-nowrap">
            Exclusive Obsidian &amp; Gold Workspace
          </span>
        </div>
      )}

      {/* Honest Runtime Availability Banner when language is non-executable */}
      {(!canRun || isReadOnlyShared) && (
        <div className="px-4 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between gap-2 shrink-0">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {isReadOnlyShared
              ? `Viewing shared project by ${draft.ownerName} in read-only mode.`
              : isDisabledByAdmin
                ? `${language.name} execution has been temporarily disabled by a platform administrator.`
                : `${language.name}: ${language.availabilityNote}`}
          </span>
        </div>
      )}

      {/* MAIN WORKSPACE BODY */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT SIDEBAR: FILE EXPLORER */}
        {showExplorer && (
          <>
            <aside
              style={{ width: leftWidth }}
              className="hidden md:flex flex-col bg-white dark:bg-[#0F1524] border-r border-slate-200 dark:border-slate-800 shrink-0"
            >
              <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Explorer
                </span>
                {!isReadOnlyShared && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingKind('file');
                        setNewEntryName('');
                      }}
                      title="New File"
                      className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <FilePlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingKind('folder');
                        setNewEntryName('');
                      }}
                      title="New Folder"
                      className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="p-2 border-b border-slate-200 dark:border-slate-800/80">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={fileSearch}
                    onChange={(e) => setFileSearch(e.target.value)}
                    placeholder="Filter files..."
                    className="w-full pl-8 pr-2 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {creatingKind && (
                <form
                  onSubmit={handleCreateEntry}
                  className="p-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-1.5"
                >
                  <input
                    type="text"
                    autoFocus
                    value={newEntryName}
                    onChange={(e) => setNewEntryName(e.target.value)}
                    placeholder={
                      creatingKind === 'folder' ? 'src/utils' : `helper.${language.extension}`
                    }
                    className="w-full px-2 py-1 text-xs font-mono-code rounded border border-blue-500 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setCreatingKind(null)}
                      className="px-2 py-0.5 text-[11px] text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-medium"
                    >
                      Create
                    </button>
                  </div>
                </form>
              )}

              <div className="flex-1 overflow-y-auto py-1">
                {filteredFiles.map((file) => {
                  const isActive = file.id === activeFile?.id;
                  const isRenaming = renamingFileId === file.id;

                  return (
                    <div
                      key={file.id}
                      className={`group flex items-center justify-between gap-1 px-3 py-1.5 text-xs transition-colors ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      {isRenaming ? (
                        <div className="flex items-center gap-1 flex-1 min-w-0">
                          <input
                            type="text"
                            autoFocus
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleRenameFile(file);
                              if (e.key === 'Escape') setRenamingFileId(null);
                            }}
                            className="flex-1 min-w-0 px-1.5 py-0.5 text-xs font-mono-code rounded border border-blue-500 bg-white dark:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameFile(file)}
                            className="text-emerald-500"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openFileTab(file)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left"
                          >
                            {file.isFolder ? (
                              <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            ) : (
                              <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate font-mono-code text-[12px]">{file.path}</span>
                          </button>

                          {!isReadOnlyShared && (
                            <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingFileId(file.id);
                                  setRenameText(file.path);
                                }}
                                title="Rename"
                                className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFile(file)}
                                title="Delete"
                                className="p-0.5 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                {language.supportsMultiFile
                  ? 'Multi-file execution enabled'
                  : 'Single active file execution'}
              </div>
            </aside>
            <div
              onMouseDown={startResizeLeft}
              className="hidden md:block w-1 bg-transparent hover:bg-blue-500/50 resize-handle-h shrink-0"
            />
          </>
        )}

        {/* CENTER COLUMN: TABS + EDITOR + OPTIONAL WEB PREVIEW + BOTTOM PANEL */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* Code Editor Pane */}
            <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
              {/* Editor Tabs */}
              <div className="h-9 bg-slate-100 dark:bg-[#0B101D] border-b border-slate-200 dark:border-slate-800 flex items-center overflow-x-auto shrink-0">
                {openTabIds.map((tabId) => {
                  const file = draft.files.find((f) => f.id === tabId);
                  if (!file) return null;
                  const active = file.id === activeFile?.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => setActiveFileId(file.id)}
                      className={`group h-full px-3 flex items-center gap-2 text-xs font-mono-code border-r border-slate-200 dark:border-slate-800 whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-white dark:bg-[#0B101D] text-slate-900 dark:text-slate-100 border-t-2 border-t-blue-500'
                          : 'bg-slate-100 dark:bg-[#0F1524] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      <span>{file.name}</span>
                      {openTabIds.length > 1 && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => closeTab(file.id, e)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') closeTab(file.id, e as any);
                          }}
                          className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                          aria-label={`Close ${file.name}`}
                        >
                          <X className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Monaco Editor */}
              <div className="flex-1 min-h-0 relative">
                {activeFile ? (
                  <Editor
                    height="100%"
                    path={activeFile.path}
                    language={getMonacoLanguageForFile(activeFile.name, draft.languageId)}
                    value={activeFile.content}
                    theme={resolvedEditorTheme}
                    beforeMount={handleBeforeMount}
                    onMount={handleEditorMount}
                    onChange={(val) => {
                      if (isReadOnlyShared) return;
                      const updatedText = val ?? '';
                      mutateDraft((prev) => ({
                        ...prev,
                        files: prev.files.map((f) =>
                          f.id === activeFile.id ? { ...f, content: updatedText } : f
                        ),
                      }));
                    }}
                    options={{
                      readOnly: isReadOnlyShared,
                      fontSize: preferences.fontSize,
                      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
                      fontLigatures: true,
                      tabSize: preferences.tabSize,
                      wordWrap: preferences.wordWrap ? 'on' : 'off',
                      minimap: { enabled: preferences.minimap },
                      automaticLayout: true,
                      scrollBeyondLastLine: false,
                      smoothScrolling: true,
                      cursorBlinking: 'smooth',
                      bracketPairColorization: { enabled: true },
                      autoClosingBrackets: 'always',
                      autoClosingQuotes: 'always',
                      folding: true,
                      lineNumbers: 'on',
                      renderLineHighlight: 'all',
                      padding: { top: 12, bottom: 12 },
                    }}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    Select or create a file to start coding.
                  </div>
                )}
              </div>
            </div>

            {/* Dedicated Web Playground Preview Split */}
            {isWebPreviewLang && showWebPreview && (
              <div className="w-[46%] min-w-[300px] hidden lg:flex h-full">
                <WebPreviewPane
                  files={draft.files}
                  languageId={draft.languageId}
                  refreshNonce={previewNonce}
                  onRefresh={() => setPreviewNonce((n) => n + 1)}
                />
              </div>
            )}
          </div>

          {/* RESIZABLE BOTTOM PANEL */}
          {showBottom && (
            <>
              <div
                onMouseDown={startResizeBottom}
                className="h-1 bg-transparent hover:bg-blue-500/50 resize-handle-v shrink-0"
              />
              <div style={{ height: bottomHeight }} className="shrink-0 min-h-0">
                <BottomPanel
                  activeTab={bottomTab}
                  onChangeTab={setBottomTab}
                  running={running}
                  runningTests={runningTests}
                  result={execResult}
                  executionError={execError}
                  stdin={stdin}
                  onChangeStdin={setStdin}
                  sampleStdin={language.sampleStdin}
                  testCases={draft.testCases}
                  testResults={testResults}
                  canExecuteJudge0={canExecuteJudge0}
                  onChangeTestCases={(cases: TestCase[]) =>
                    mutateDraft((prev) => ({ ...prev, testCases: cases }))
                  }
                  onRunAllTests={() => void handleRunAllTests()}
                  onRerun={() => void handleRun()}
                  onClearOutput={() => {
                    setExecResult(null);
                    setExecError(null);
                  }}
                  onJumpToLine={handleJumpToLine}
                  onExplainErrorWithAi={(errText) => {
                    setShowRight(true);
                    setAiPendingPrompt({
                      action: 'explain-error',
                      prompt: `Explain and fix this error:\n${errText}`,
                      nonce: Date.now(),
                    });
                  }}
                />
              </div>
            </>
          )}
        </div>

        {/* RESIZABLE RIGHT SIDEBAR: NOVA AI + BUILDER + DOCS + PROJECT INFO (Desktop lg+ docked, <lg slide-over drawer) */}
        {showRight && (
          <>
            <div
              onMouseDown={startResizeRight}
              className="hidden lg:block w-1 bg-transparent hover:bg-blue-500/50 resize-handle-h shrink-0"
            />
            <aside style={{ width: rightWidth }} className="hidden lg:flex flex-col shrink-0">
              <NovaAiSidebar
                language={language}
                activeFileName={activeFile?.name || language.defaultFileName}
                activeCode={activeFile?.content || ''}
                selectedCode={selectedCode}
                stdout={execResult?.stdout || ''}
                stderr={execResult?.stderr || ''}
                compileOutput={execResult?.compileOutput || ''}
                executionStatus={execResult?.status || ''}
                lastErrorOutput={lastErrorOutput}
                project={draft}
                isFounderEdition={isFounder}
                canUndoAi={aiUndoStack.length > 0}
                pendingPrompt={aiPendingPrompt}
                onPreviewApplyCode={handlePreviewApplyAiCode}
                onUndoAiChange={handleUndoAiChange}
                onOpenGeneratedProject={onOpenGeneratedProject}
                onShareProject={() => onOpenShareModal(draft)}
                onExportZip={() => void exportProjectAsZip(draft)}
              />
            </aside>

            {/* Mobile & Tablet (< 1024px) Slide-Over Drawer for Nova AI */}
            <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]">
              <div
                className="flex-1"
                onClick={() => setShowRight(false)}
                aria-hidden="true"
              />
              <div className="w-[min(92vw,380px)] h-full shadow-2xl">
                <NovaAiSidebar
                  language={language}
                  activeFileName={activeFile?.name || language.defaultFileName}
                  activeCode={activeFile?.content || ''}
                  selectedCode={selectedCode}
                  stdout={execResult?.stdout || ''}
                  stderr={execResult?.stderr || ''}
                  compileOutput={execResult?.compileOutput || ''}
                  executionStatus={execResult?.status || ''}
                  lastErrorOutput={lastErrorOutput}
                  project={draft}
                  isFounderEdition={isFounder}
                  canUndoAi={aiUndoStack.length > 0}
                  pendingPrompt={aiPendingPrompt}
                  onPreviewApplyCode={handlePreviewApplyAiCode}
                  onUndoAiChange={handleUndoAiChange}
                  onOpenGeneratedProject={(payload) => {
                    setShowRight(false);
                    onOpenGeneratedProject(payload);
                  }}
                  onShareProject={() => onOpenShareModal(draft)}
                  onExportZip={() => void exportProjectAsZip(draft)}
                  onCloseMobile={() => setShowRight(false)}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Floating Nova AI Button on Small/Tablet Screens when panel is closed */}
      {!showRight && (
        <div className="lg:hidden fixed bottom-4 right-4 z-40">
          <button
            type="button"
            onClick={() => setShowRight(true)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold shadow-xl border ${
              isFounder
                ? 'bg-gradient-to-r from-[#C89F2E] to-[#E5C158] text-[#090806] border-[#F3D77A]/50'
                : 'bg-blue-600 text-white border-blue-400/40'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Nova AI</span>
          </button>
        </div>
      )}

      {/* Diff Preview Modal before Applying AI Code Changes */}
      <CodeDiffModal
        open={Boolean(pendingAiDiff)}
        fileName={pendingAiDiff?.fileName || ''}
        originalCode={pendingAiDiff?.originalCode || ''}
        proposedCode={pendingAiDiff?.proposedCode || ''}
        isFounderEdition={isFounder}
        onConfirm={handleConfirmAiDiff}
        onCancel={() => setPendingAiDiff(null)}
      />
    </div>
  );
}
