import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Clock,
  Code2,
  Compass,
  Crown,
  FolderCode,
  LayoutDashboard,
  Menu,
  Moon,
  Play,
  Search,
  Settings,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SpecialCodeScreen } from './components/SpecialCodeScreen';
import { FounderRevealScreen } from './components/FounderRevealScreen';
import { DashboardView } from './components/DashboardView';
import { LanguageExplorerView } from './components/LanguageExplorerView';
import { ProjectsLibraryView } from './components/ProjectsLibraryView';
import { AiAssistantView } from './components/AiAssistantView';
import { LearningModeView } from './components/LearningModeView';
import { HistoryView } from './components/HistoryView';
import { AdminView } from './components/AdminView';
import { WorkspaceView } from './components/WorkspaceView';
import { CommandPalette } from './components/CommandPalette';
import { SettingsModal } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { getLanguageById } from './data/languages';
import { generateSafeId } from './lib/firebase';
import {
  createCloudExecutionRecord,
  createCloudProject,
  deleteCloudExecutionRecord,
  deleteCloudProject,
  getPlatformSettings,
  getProjectById,
  listUserExecutions,
  listUserLearningProgress,
  listUserProjects,
  loadGuestHistory,
  loadGuestLearning,
  loadGuestProjects,
  saveCloudLearningProgress,
  saveGuestHistory,
  saveGuestLearning,
  saveGuestProjects,
  toggleCloudProjectFavorite,
  updateCloudProjectContent,
  updateCloudProjectSharing,
} from './lib/projectService';
import {
  AppView,
  EntryStage,
  ExecutionHistoryRecord,
  ExperienceEdition,
  FounderDedication,
  GeneratedProjectPayload,
  LearningProgressRecord,
  PlatformSettings,
  ProjectFile,
  ProjectRecord,
  ProjectTemplate,
  ProjectVisibility,
  TutorialLesson,
} from './types/ide';

function buildStarterProject(languageId: string, folder = 'General', ownerId = 'guest'): ProjectRecord {
  const lang = getLanguageById(languageId);
  const isWeb = lang.executionMode === 'web-preview';
  const now = new Date().toISOString();

  let files: ProjectFile[];
  if (languageId === 'web-playground') {
    files = [
      {
        id: generateSafeId('f'),
        path: 'index.html',
        name: 'index.html',
        content: lang.starterCode,
      },
      {
        id: generateSafeId('f'),
        path: 'style.css',
        name: 'style.css',
        content: `* { box-sizing: border-box; }\nbody { font-family: system-ui, sans-serif; background: #0b1120; color: #f8fafc; padding: 2rem; }\n.card { max-width: 520px; margin: 0 auto; background: #111827; border: 1px solid #1e293b; border-radius: 12px; padding: 1.5rem; }\n.eyebrow { color: #60a5fa; font-size: 0.78rem; font-weight: 600; }\n.subtitle { color: #94a3b8; line-height: 1.5; }\n.counter-row { display: flex; align-items: center; gap: 1rem; margin-top: 1.25rem; }\nbutton { background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: 0.45rem 1rem; font-weight: 600; cursor: pointer; }\n`,
      },
      {
        id: generateSafeId('f'),
        path: 'script.js',
        name: 'script.js',
        content: `let count = 0;\nconst valueEl = document.getElementById('countValue');\ndocument.getElementById('incBtn')?.addEventListener('click', () => {\n  count += 1;\n  valueEl.textContent = String(count);\n  console.log('Count incremented to', count);\n});\ndocument.getElementById('decBtn')?.addEventListener('click', () => {\n  count -= 1;\n  valueEl.textContent = String(count);\n  console.log('Count decremented to', count);\n});\n`,
      },
    ];
  } else {
    files = [
      {
        id: generateSafeId('f'),
        path: lang.defaultFileName,
        name: lang.defaultFileName,
        content: lang.starterCode,
      },
    ];
  }

  return {
    id: generateSafeId('proj'),
    ownerId,
    ownerName: 'Developer',
    name: `${lang.name} Scratchpad`,
    description: '',
    languageId: lang.id,
    versionId: lang.defaultVersionId,
    folder,
    visibility: 'private',
    shareToken: generateSafeId('sh'),
    allowFork: true,
    isFavorite: false,
    isWebProject: isWeb,
    files,
    testCases: [],
    createdAt: now,
    updatedAt: now,
    isLocalGuest: ownerId === 'guest',
  };
}

function CodeNovaShell() {
  const {
    firebaseUser,
    profile,
    preferences,
    authReady,
    isAdmin,
    isGuest,
    signInWithGoogle,
    updatePreferences,
    recordRecentLanguage,
  } = useAuth();
  const { notify } = useToast();

  const [entryStage, setEntryStage] = useState<EntryStage>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('project') ? 'app' : 'welcome';
  });
  const [edition, setEdition] = useState<ExperienceEdition>('normal');
  const [, setFounderToken] = useState<string | null>(null);
  const [founderDedication, setFounderDedication] = useState<FounderDedication | null>(null);

  const [view, setView] = useState<AppView>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [history, setHistory] = useState<ExecutionHistoryRecord[]>([]);
  const [learningProgress, setLearningProgress] = useState<Record<string, LearningProgressRecord>>({});
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(null);
  const [activeProjectIsSharedReadOnly, setActiveProjectIsSharedReadOnly] = useState(false);
  const [activeInitialStdin, setActiveInitialStdin] = useState<string>('');

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareProjectTarget, setShareProjectTarget] = useState<ProjectRecord | null>(null);

  // Load user data (Firestore when signed in, localStorage when Guest)
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    async function loadWorkspaceData() {
      setLoadingData(true);
      try {
        const globalCfg = await getPlatformSettings();
        if (!cancelled && globalCfg) {
          setPlatformSettings(globalCfg);
        }

        if (firebaseUser) {
          const [projList, execList, learnMap] = await Promise.all([
            listUserProjects(firebaseUser.uid),
            listUserExecutions(firebaseUser.uid),
            listUserLearningProgress(firebaseUser.uid),
          ]);
          if (!cancelled) {
            setProjects(projList);
            setHistory(execList);
            setLearningProgress(learnMap);
          }
        } else {
          if (!cancelled) {
            setProjects(loadGuestProjects());
            setHistory(loadGuestHistory());
            setLearningProgress(loadGuestLearning());
          }
        }
      } catch (err) {
        console.error('Failed loading workspace data:', err);
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    void loadWorkspaceData();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser]);

  // Handle shared project URL parameter (?project=<id>)
  useEffect(() => {
    if (!authReady) return;
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('project');
    if (!sharedId) return;

    getProjectById(sharedId)
      .then((sharedProj) => {
        if (sharedProj) {
          const isOwner = Boolean(firebaseUser && sharedProj.ownerId === firebaseUser.uid);
          setActiveProject(sharedProj);
          setActiveProjectIsSharedReadOnly(!isOwner);
          setView('compiler');
          notify(
            isOwner
              ? `Opened your project "${sharedProj.name}".`
              : `Opened shared project "${sharedProj.name}".`,
            'info'
          );
        } else {
          notify('Shared project could not be found or is private.', 'error');
        }
      })
      .catch(() => {
        notify('You do not have permission to view this private project.', 'error');
      });
  }, [authReady, firebaseUser, notify]);

  // Global Command Palette Shortcut (Ctrl+K or Ctrl+Shift+P)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Workspace Opening Helpers
  const openCompilerForLanguage = useCallback(
    (languageId = 'python', folder = 'General') => {
      recordRecentLanguage(languageId);
      const starter = buildStarterProject(languageId, folder, firebaseUser?.uid || 'guest');
      starter.ownerName = profile?.displayName || 'Developer';
      setActiveProject(starter);
      setActiveProjectIsSharedReadOnly(false);
      setActiveInitialStdin(getLanguageById(languageId).sampleStdin || '');
      setView('compiler');
    },
    [firebaseUser, profile, recordRecentLanguage]
  );

  const openExistingProject = useCallback(
    (project: ProjectRecord) => {
      recordRecentLanguage(project.languageId);
      setActiveProject(project);
      setActiveProjectIsSharedReadOnly(false);
      setActiveInitialStdin('');
      setView('compiler');
    },
    [recordRecentLanguage]
  );

  const createFromTemplate = useCallback(
    (tpl: ProjectTemplate) => {
      recordRecentLanguage(tpl.languageId);
      const lang = getLanguageById(tpl.languageId);
      const now = new Date().toISOString();
      const proj: ProjectRecord = {
        id: generateSafeId('proj'),
        ownerId: firebaseUser?.uid || 'guest',
        ownerName: profile?.displayName || 'Developer',
        name: tpl.name,
        description: tpl.description,
        languageId: tpl.languageId,
        versionId: lang.defaultVersionId,
        folder: tpl.category,
        visibility: 'private',
        shareToken: generateSafeId('sh'),
        allowFork: true,
        isFavorite: false,
        isWebProject: tpl.isWebProject,
        files: tpl.files.map((f) => ({ ...f, id: generateSafeId('f') })),
        testCases: (tpl.testCases || []).map((tc) => ({ ...tc, id: generateSafeId('tc') })),
        createdAt: now,
        updatedAt: now,
        isLocalGuest: !firebaseUser,
      };
      setActiveProject(proj);
      setActiveProjectIsSharedReadOnly(false);
      setActiveInitialStdin(tpl.testCases?.[0]?.stdin || '');
      setView('compiler');
      notify(`Loaded "${tpl.name}" template.`, 'success');
    },
    [firebaseUser, profile, recordRecentLanguage, notify]
  );

  const tryLessonInCompiler = useCallback(
    (lesson: TutorialLesson) => {
      recordRecentLanguage(lesson.languageId);
      const lang = getLanguageById(lesson.languageId);
      const now = new Date().toISOString();
      const proj: ProjectRecord = {
        id: generateSafeId('proj'),
        ownerId: firebaseUser?.uid || 'guest',
        ownerName: profile?.displayName || 'Developer',
        name: lesson.title,
        description: lesson.summary,
        languageId: lesson.languageId,
        versionId: lang.defaultVersionId,
        folder: 'Learning',
        visibility: 'private',
        shareToken: generateSafeId('sh'),
        allowFork: true,
        isFavorite: false,
        isWebProject: lang.executionMode === 'web-preview',
        files: [
          {
            id: generateSafeId('f'),
            path: lang.defaultFileName,
            name: lang.defaultFileName,
            content: lesson.code,
          },
        ],
        testCases: lesson.testCases || [],
        createdAt: now,
        updatedAt: now,
        isLocalGuest: !firebaseUser,
      };
      setActiveProject(proj);
      setActiveProjectIsSharedReadOnly(false);
      setActiveInitialStdin(lesson.sampleStdin || '');
      setView('compiler');
    },
    [firebaseUser, profile, recordRecentLanguage]
  );

  // Launch single-file AI generated code directly in Compiler
  const openCodeInCompiler = useCallback(
    (languageId: string, code: string, title?: string) => {
      recordRecentLanguage(languageId);
      const lang = getLanguageById(languageId);
      const now = new Date().toISOString();
      const proj: ProjectRecord = {
        id: generateSafeId('proj'),
        ownerId: firebaseUser?.uid || 'guest',
        ownerName: profile?.displayName || 'Developer',
        name: title || `Nova AI ${lang.name} Project`,
        description: 'Generated with Nova AI Assistant',
        languageId: lang.id,
        versionId: lang.defaultVersionId,
        folder: 'AI Generated',
        visibility: 'private',
        shareToken: generateSafeId('sh'),
        allowFork: true,
        isFavorite: false,
        isWebProject: lang.executionMode === 'web-preview',
        files: [
          {
            id: generateSafeId('f'),
            path: lang.defaultFileName,
            name: lang.defaultFileName,
            content: code,
          },
        ],
        testCases: [],
        createdAt: now,
        updatedAt: now,
        isLocalGuest: !firebaseUser,
      };
      setActiveProject(proj);
      setActiveProjectIsSharedReadOnly(false);
      setActiveInitialStdin(lang.sampleStdin || '');
      setView('compiler');
      notify(`Opened ${proj.name} in compiler.`, 'success');
    },
    [firebaseUser, profile, recordRecentLanguage, notify]
  );

  // Launch multi-file AI generated project directly in Compiler
  const openGeneratedProject = useCallback(
    (payload: GeneratedProjectPayload) => {
      recordRecentLanguage(payload.languageId);
      const lang = getLanguageById(payload.languageId);
      const now = new Date().toISOString();
      const proj: ProjectRecord = {
        id: generateSafeId('proj'),
        ownerId: firebaseUser?.uid || 'guest',
        ownerName: profile?.displayName || 'Developer',
        name: payload.projectName,
        description: payload.description,
        languageId: lang.id,
        versionId: lang.defaultVersionId,
        folder: 'AI Generated',
        visibility: 'private',
        shareToken: generateSafeId('sh'),
        allowFork: true,
        isFavorite: false,
        isWebProject: payload.isWebProject || lang.executionMode === 'web-preview',
        files: payload.files.map((f) => ({
          id: generateSafeId('f'),
          path: f.path,
          name: f.path.split('/').pop() || f.path,
          content: f.content,
        })),
        testCases: (payload.testCases || []).map((tc) => ({
          id: generateSafeId('tc'),
          name: tc.name,
          stdin: tc.stdin,
          expectedOutput: tc.expectedOutput,
        })),
        createdAt: now,
        updatedAt: now,
        isLocalGuest: !firebaseUser,
      };
      setActiveProject(proj);
      setActiveProjectIsSharedReadOnly(false);
      setActiveInitialStdin(proj.testCases[0]?.stdin || '');
      setView('compiler');
      notify(`Loaded multi-file project "${proj.name}" (${proj.files.length} files).`, 'success');
    },
    [firebaseUser, profile, recordRecentLanguage, notify]
  );

  // Persist Project (Cloud Firestore or Guest localStorage)
  const handleSaveProject = useCallback(
    async (updated: ProjectRecord): Promise<ProjectRecord | null> => {
      const now = new Date().toISOString();
      const existsInList = projects.some((p) => p.id === updated.id);

      if (firebaseUser) {
        if (existsInList && !updated.isLocalGuest) {
          await updateCloudProjectContent(updated.id, {
            name: updated.name,
            description: updated.description,
            languageId: updated.languageId,
            versionId: updated.versionId,
            folder: updated.folder,
            isWebProject: updated.isWebProject,
            files: updated.files,
            testCases: updated.testCases,
          });
          const refreshed = { ...updated, updatedAt: now, isLocalGuest: false };
          setProjects((prev) => [refreshed, ...prev.filter((p) => p.id !== refreshed.id)]);
          return refreshed;
        } else {
          const created = await createCloudProject(
            firebaseUser.uid,
            profile?.displayName || 'Developer',
            {
              name: updated.name,
              description: updated.description,
              languageId: updated.languageId,
              versionId: updated.versionId,
              folder: updated.folder,
              visibility: updated.visibility,
              shareToken: updated.shareToken,
              allowFork: updated.allowFork,
              isFavorite: updated.isFavorite,
              isWebProject: updated.isWebProject,
              files: updated.files,
              testCases: updated.testCases,
            }
          );
          setProjects((prev) => [created, ...prev.filter((p) => p.id !== updated.id)]);
          return created;
        }
      } else {
        const localSaved: ProjectRecord = {
          ...updated,
          ownerId: 'guest',
          updatedAt: now,
          isLocalGuest: true,
        };
        const nextList = [localSaved, ...projects.filter((p) => p.id !== localSaved.id)];
        setProjects(nextList);
        saveGuestProjects(nextList);
        return localSaved;
      }
    },
    [firebaseUser, profile, projects]
  );

  const handleForkSharedProject = useCallback(
    async (shared: ProjectRecord) => {
      const forked: ProjectRecord = {
        ...shared,
        id: generateSafeId('proj'),
        name: `${shared.name} (Fork)`,
        visibility: 'private',
        isFavorite: false,
        isLocalGuest: !firebaseUser,
      };
      const saved = await handleSaveProject(forked);
      if (saved) {
        setActiveProject(saved);
        setActiveProjectIsSharedReadOnly(false);
        window.history.replaceState({}, '', window.location.pathname);
        notify('Forked project into your workspace.', 'success');
      }
    },
    [firebaseUser, handleSaveProject, notify]
  );

  const handleToggleFavorite = useCallback(
    async (project: ProjectRecord) => {
      const nextFav = !project.isFavorite;
      setProjects((prev) =>
        prev.map((p) => (p.id === project.id ? { ...p, isFavorite: nextFav } : p))
      );
      if (firebaseUser && !project.isLocalGuest) {
        try {
          await toggleCloudProjectFavorite(project.id, nextFav);
        } catch (err: any) {
          notify(err?.message || 'Unable to update favorite status.', 'error');
        }
      } else {
        const nextList = projects.map((p) =>
          p.id === project.id ? { ...p, isFavorite: nextFav } : p
        );
        saveGuestProjects(nextList);
      }
    },
    [firebaseUser, projects, notify]
  );

  const handleRenameProject = useCallback(
    async (project: ProjectRecord, newName: string, newFolder: string) => {
      const updated = { ...project, name: newName, folder: newFolder };
      await handleSaveProject(updated);
      notify('Project updated.', 'success');
    },
    [handleSaveProject, notify]
  );

  const handleDuplicateProject = useCallback(
    async (project: ProjectRecord) => {
      const copy: ProjectRecord = {
        ...project,
        id: generateSafeId('proj'),
        name: `${project.name} Copy`,
        visibility: 'private',
        isFavorite: false,
        isLocalGuest: !firebaseUser,
      };
      await handleSaveProject(copy);
      notify('Project duplicated.', 'success');
    },
    [firebaseUser, handleSaveProject, notify]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      const nextList = projects.filter((p) => p.id !== projectId);
      setProjects(nextList);
      if (firebaseUser && target && !target.isLocalGuest) {
        try {
          await deleteCloudProject(projectId);
        } catch (err: any) {
          notify(err?.message || 'Unable to delete project.', 'error');
          return;
        }
      } else {
        saveGuestProjects(nextList);
      }
      notify('Project deleted.', 'info');
    },
    [firebaseUser, projects, notify]
  );

  const handleSaveSharing = useCallback(
    async (project: ProjectRecord, visibility: ProjectVisibility, allowFork: boolean) => {
      if (!firebaseUser) return;
      let target = project;
      if (!projects.some((p) => p.id === project.id) || project.isLocalGuest) {
        const saved = await handleSaveProject(project);
        if (!saved) return;
        target = saved;
      }
      await updateCloudProjectSharing(target.id, visibility, target.shareToken, allowFork);
      const updated = { ...target, visibility, allowFork };
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      if (activeProject?.id === updated.id) {
        setActiveProject(updated);
      }
      notify(`Sharing updated to ${visibility}.`, 'success');
    },
    [firebaseUser, projects, activeProject, handleSaveProject, notify]
  );

  // Execution History Persistence
  const handleRecordExecution = useCallback(
    (entry: Omit<ExecutionHistoryRecord, 'id' | 'ownerId' | 'createdAt'>) => {
      if (firebaseUser) {
        createCloudExecutionRecord(firebaseUser.uid, entry)
          .then((saved) => {
            setHistory((prev) => [saved, ...prev.slice(0, 49)]);
          })
          .catch((err) => console.error('Failed saving execution log:', err));
      } else {
        const localRec: ExecutionHistoryRecord = {
          ...entry,
          id: generateSafeId('exec'),
          ownerId: 'guest',
          createdAt: new Date().toISOString(),
        };
        setHistory((prev) => {
          const next = [localRec, ...prev.slice(0, 39)];
          saveGuestHistory(next);
          return next;
        });
      }
    },
    [firebaseUser]
  );

  const handleDeleteExecution = useCallback(
    async (recordId: string) => {
      setHistory((prev) => {
        const next = prev.filter((h) => h.id !== recordId);
        if (!firebaseUser) saveGuestHistory(next);
        return next;
      });
      if (firebaseUser) {
        try {
          await deleteCloudExecutionRecord(recordId);
        } catch (err: any) {
          notify(err?.message || 'Unable to delete execution entry.', 'error');
        }
      }
    },
    [firebaseUser, notify]
  );

  const handleReopenExecution = useCallback(
    (record: ExecutionHistoryRecord) => {
      const lang = getLanguageById(record.languageId);
      const now = new Date().toISOString();
      const reopened: ProjectRecord = {
        id: generateSafeId('proj'),
        ownerId: firebaseUser?.uid || 'guest',
        ownerName: profile?.displayName || 'Developer',
        name: `${record.projectName} (Reopened)`,
        description: `Reopened from execution on ${new Date(record.createdAt).toLocaleString()}`,
        languageId: lang.id,
        versionId: lang.defaultVersionId,
        folder: 'History',
        visibility: 'private',
        shareToken: generateSafeId('sh'),
        allowFork: true,
        isFavorite: false,
        isWebProject: lang.executionMode === 'web-preview',
        files: [
          {
            id: generateSafeId('f'),
            path: lang.defaultFileName,
            name: lang.defaultFileName,
            content: record.codeSnapshot,
          },
        ],
        testCases: [],
        createdAt: now,
        updatedAt: now,
        isLocalGuest: !firebaseUser,
      };
      setActiveProject(reopened);
      setActiveProjectIsSharedReadOnly(false);
      setActiveInitialStdin(record.stdin);
      setView('compiler');
    },
    [firebaseUser, profile]
  );

  // Learning Progress Persistence
  const handleToggleLessonCompleted = useCallback(
    async (lesson: TutorialLesson, completed: boolean) => {
      if (firebaseUser) {
        try {
          const saved = await saveCloudLearningProgress(
            firebaseUser.uid,
            lesson.id,
            completed,
            lesson.code
          );
          setLearningProgress((prev) => ({ ...prev, [lesson.id]: saved }));
        } catch (err: any) {
          notify(err?.message || 'Unable to save learning progress.', 'error');
        }
      } else {
        const now = new Date().toISOString();
        const local: LearningProgressRecord = {
          id: `guest_${lesson.id}`,
          ownerId: 'guest',
          lessonId: lesson.id,
          completed,
          savedCode: lesson.code,
          createdAt: now,
          updatedAt: now,
        };
        setLearningProgress((prev) => {
          const next = { ...prev, [lesson.id]: local };
          saveGuestLearning(next);
          return next;
        });
      }
    },
    [firebaseUser, notify]
  );

  const disabledLanguages = platformSettings?.disabledLanguages || [];
  const isFounder = edition === 'founder';

  // Entry Experience Screens (Welcome -> Secret Code -> Cinematic Founder Reveal)
  if (entryStage === 'welcome') {
    return (
      <WelcomeScreen
        onSelectSpecialCode={() => setEntryStage('code-entry')}
        onContinueNormally={() => {
          setEdition('normal');
          setFounderToken(null);
          setFounderDedication(null);
          setEntryStage('app');
          setView('dashboard');
        }}
      />
    );
  }

  if (entryStage === 'code-entry') {
    return (
      <SpecialCodeScreen
        onBack={() => setEntryStage('welcome')}
        onContinueNormally={() => {
          setEdition('normal');
          setFounderToken(null);
          setFounderDedication(null);
          setEntryStage('app');
          setView('dashboard');
        }}
        onVerified={(token, dedication) => {
          setFounderToken(token);
          setFounderDedication(dedication);
          setEntryStage('founder-reveal');
        }}
      />
    );
  }

  if (entryStage === 'founder-reveal' && founderDedication) {
    return (
      <FounderRevealScreen
        dedication={founderDedication}
        onEnterFounderEdition={() => {
          setEdition('founder');
          if (preferences.theme !== 'dark') {
            void updatePreferences({ theme: 'dark', editorTheme: 'codenova-dark' });
          }
          setEntryStage('app');
          setView('dashboard');
        }}
      />
    );
  }

  // Dedicated Full-Viewport Compiler Mode
  if (view === 'compiler' && activeProject) {
    return (
      <>
        <WorkspaceView
          project={activeProject}
          edition={edition}
          founderDedication={founderDedication}
          isReadOnlyShared={activeProjectIsSharedReadOnly}
          disabledLanguages={disabledLanguages}
          initialStdin={activeInitialStdin}
          onBack={() => setView('dashboard')}
          onSaveProject={handleSaveProject}
          onForkSharedProject={handleForkSharedProject}
          onRecordExecution={handleRecordExecution}
          onOpenShareModal={(proj) => setShareProjectTarget(proj)}
          onOpenSettings={() => setSettingsOpen(true)}
          onProjectMutatedLocally={(next) => setActiveProject(next)}
          onOpenGeneratedProject={openGeneratedProject}
        />
        <CommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          projects={projects}
          theme={preferences.theme}
          onToggleTheme={() =>
            void updatePreferences({
              theme: preferences.theme === 'dark' ? 'light' : 'dark',
              editorTheme: preferences.theme === 'dark' ? 'light' : 'codenova-dark',
            })
          }
          onOpenLanguage={(id) => openCompilerForLanguage(id)}
          onOpenProject={openExistingProject}
          onCreateFromTemplate={createFromTemplate}
          onTryLesson={tryLessonInCompiler}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <ShareModal
          project={shareProjectTarget}
          isGuest={isGuest}
          onClose={() => setShareProjectTarget(null)}
          onSaveSharing={handleSaveSharing}
          onSignIn={() => void signInWithGoogle()}
        />
      </>
    );
  }

  const navItems: { id: AppView; label: string; icon: React.ComponentType<any>; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'languages', label: 'Languages', icon: Compass },
    { id: 'projects', label: 'Projects', icon: FolderCode },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Bot },
    { id: 'learning', label: 'Docs & Learn', icon: BookOpen },
    { id: 'history', label: 'History', icon: Clock },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'Admin', icon: Shield, adminOnly: true }] : []),
  ];

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isFounder
          ? 'bg-[#050507] text-[#F5EFE0]'
          : 'bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Global Maintenance Banner if set by Admin */}
      {platformSettings?.maintenanceMessage && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-6 py-2 text-xs text-amber-800 dark:text-amber-300 text-center font-medium">
          {platformSettings.maintenanceMessage}
        </div>
      )}

      {/* Top Bar Contract (Clean Single-Line Header) */}
      <header
        className={`sticky top-0 z-40 h-16 border-b backdrop-blur-sm ${
          isFounder
            ? 'border-[#D4AF37]/25 bg-[#070709]/95'
            : 'border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#090D16]/95'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            {isFounder ? (
              <>
                <Crown className="w-5 h-5 text-[#D4AF37]" />
                <span className="bg-gradient-to-r from-[#FFF3C4] via-[#E5C158] to-[#C89F2E] bg-clip-text text-transparent">
                  CODENOVA
                </span>
                <span className="hidden xl:inline text-[11px] font-semibold tracking-[0.18em] uppercase text-[#C89F2E]">
                  · GOLD EDITION
                </span>
              </>
            ) : (
              <>
                <Code2 className="w-5 h-5 text-blue-600 dark:text-blue-500" />
                <span className="text-slate-900 dark:text-slate-50">CodeNova</span>
              </>
            )}
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  view === item.id
                    ? isFounder
                      ? 'border-[#D4AF37] text-[#F5EFE0]'
                      : 'border-blue-600 text-slate-900 dark:text-slate-50'
                    : isFounder
                      ? 'border-transparent text-[#A89E84] hover:text-[#F5EFE0]'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action + Compact Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              title="Command Palette (Ctrl+K)"
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            {!isFounder && (
              <button
                type="button"
                onClick={() =>
                  void updatePreferences({
                    theme: preferences.theme === 'dark' ? 'light' : 'dark',
                    editorTheme: preferences.theme === 'dark' ? 'light' : 'codenova-dark',
                  })
                }
                title="Toggle Light / Dark Theme"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
              >
                {preferences.theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Profile & Settings"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
            >
              {profile?.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <User className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openCompilerForLanguage(preferences.recentLanguages[0] || 'python')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                isFounder
                  ? 'bg-gradient-to-r from-[#C89F2E] to-[#E5C158] hover:brightness-110 text-[#090806]'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Open Compiler
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              aria-label="Toggle Menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Drawer */}
        {mobileNavOpen && (
          <div
            className={`lg:hidden border-b px-6 py-4 space-y-2 ${
              isFounder
                ? 'border-[#D4AF37]/25 bg-[#0A0A0D]'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1524]'
            }`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                    view === item.id
                      ? isFounder
                        ? 'bg-[#D4AF37]/15 text-[#E5C158]'
                        : 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                openCompilerForLanguage();
              }}
              className={`w-full mt-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold ${
                isFounder
                  ? 'bg-gradient-to-r from-[#C89F2E] to-[#E5C158] text-[#090806]'
                  : 'bg-blue-600 text-white'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              Open Compiler
            </button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1">
        {view === 'dashboard' && (
          <DashboardView
            edition={edition}
            founderDedication={founderDedication}
            projects={projects}
            history={history}
            loadingData={loadingData}
            onOpenCompiler={(langId) => openCompilerForLanguage(langId || 'python')}
            onOpenProject={openExistingProject}
            onCreateFromTemplate={createFromTemplate}
            onToggleFavorite={handleToggleFavorite}
            onNavigate={setView}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          />
        )}

        {view === 'languages' && (
          <LanguageExplorerView
            disabledLanguages={disabledLanguages}
            onOpenLanguage={(langId) => openCompilerForLanguage(langId)}
          />
        )}

        {view === 'projects' && (
          <ProjectsLibraryView
            projects={projects}
            onOpenProject={openExistingProject}
            onCreateNew={(folder) => openCompilerForLanguage('python', folder)}
            onDuplicateProject={(proj) => void handleDuplicateProject(proj)}
            onDeleteProject={(id) => void handleDeleteProject(id)}
            onRenameProject={(proj, n, f) => void handleRenameProject(proj, n, f)}
            onToggleFavorite={(proj) => void handleToggleFavorite(proj)}
            onShareProject={(proj) => setShareProjectTarget(proj)}
          />
        )}

        {view === 'ai-assistant' && (
          <AiAssistantView
            edition={edition}
            onOpenCodeInCompiler={openCodeInCompiler}
            onOpenGeneratedProject={openGeneratedProject}
          />
        )}

        {view === 'learning' && (
          <LearningModeView
            progressMap={learningProgress}
            onTryLessonInCompiler={tryLessonInCompiler}
            onToggleLessonCompleted={(lesson, done) => void handleToggleLessonCompleted(lesson, done)}
          />
        )}

        {view === 'history' && (
          <HistoryView
            history={history}
            onReopenExecution={handleReopenExecution}
            onDeleteExecution={(id) => void handleDeleteExecution(id)}
          />
        )}

        {view === 'admin' && (
          <AdminView
            platformSettings={platformSettings}
            onPlatformSettingsChange={setPlatformSettings}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer
        className={`border-t py-5 px-6 mt-12 ${
          isFounder
            ? 'border-[#D4AF37]/20 text-[#9B8D6B]'
            : 'border-slate-200 dark:border-slate-800/80 text-slate-500 dark:text-slate-400'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>
            {isFounder && founderDedication
              ? `CodeNova · Dedicated to ${founderDedication.name} — ${founderDedication.title}`
              : 'CodeNova · Your ideas. Your code. Your creation.'}
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setView('ai-assistant')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              AI Assistant
            </button>
            <button
              type="button"
              onClick={() => setView('languages')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Languages
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <Settings className="w-3.5 h-3.5" />
              Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setEdition('normal');
                setFounderToken(null);
                setFounderDedication(null);
                setEntryStage('welcome');
              }}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              {isFounder ? 'Exit Exclusive Edition' : 'Welcome Screen'}
            </button>
          </div>
        </div>
      </footer>

      {/* Global Overlays */}
      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        projects={projects}
        theme={preferences.theme}
        onToggleTheme={() =>
          void updatePreferences({
            theme: preferences.theme === 'dark' ? 'light' : 'dark',
            editorTheme: preferences.theme === 'dark' ? 'light' : 'codenova-dark',
          })
        }
        onOpenLanguage={(id) => openCompilerForLanguage(id)}
        onOpenProject={openExistingProject}
        onCreateFromTemplate={createFromTemplate}
        onTryLesson={tryLessonInCompiler}
        onOpenSettings={() => setSettingsOpen(true)}
      />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ShareModal
        project={shareProjectTarget}
        isGuest={isGuest}
        onClose={() => setShareProjectTarget(null)}
        onSaveSharing={handleSaveSharing}
        onSignIn={() => void signInWithGoogle()}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <CodeNovaShell />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
