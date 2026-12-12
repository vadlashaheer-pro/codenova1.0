import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import JSZip from 'jszip';
import { db, generateSafeId, handleFirestoreError, OperationType } from './firebase';
import {
  ExecutionHistoryRecord,
  LearningProgressRecord,
  PlatformSettings,
  ProjectFile,
  ProjectRecord,
  ProjectVisibility,
  TestCase,
  UserProfile,
} from '../types/ide';

const GUEST_PROJECTS_KEY = 'codenova_guest_projects_v1';
const GUEST_HISTORY_KEY = 'codenova_guest_history_v1';
const GUEST_LEARNING_KEY = 'codenova_guest_learning_v1';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampString(val: string | undefined | null, max: number, fallback = ''): string {
  const s = (val ?? fallback).toString();
  return s.length > max ? s.slice(0, max) : s;
}

function sanitizeFiles(files: ProjectFile[]): ProjectFile[] {
  const list = (files || []).slice(0, 30).map((f, idx) => ({
    id: clampString(f.id || `file_${idx}`, 64),
    path: clampString(f.path || f.name || `file_${idx}.txt`, 160),
    name: clampString(f.name || f.path || `file_${idx}.txt`, 100),
    content: clampString(f.content ?? '', 50000),
    isFolder: Boolean(f.isFolder),
  }));
  if (list.length === 0) {
    list.push({
      id: 'file_0',
      path: 'main.py',
      name: 'main.py',
      content: 'print("Hello CodeNova")\n',
      isFolder: false,
    });
  }
  return list;
}

function sanitizeTestCases(testCases: TestCase[]): TestCase[] {
  return (testCases || []).slice(0, 20).map((tc, idx) => ({
    id: clampString(tc.id || `tc_${idx}`, 64),
    name: clampString(tc.name || `Test Case ${idx + 1}`, 80),
    stdin: clampString(tc.stdin ?? '', 4000),
    expectedOutput: clampString(tc.expectedOutput ?? '', 4000),
  }));
}

// ---------------------------------------------------------------------------
// Guest Local Storage Helpers (used only when user is not signed in)
// ---------------------------------------------------------------------------
export function loadGuestProjects(): ProjectRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGuestProjects(projects: ProjectRecord[]) {
  try {
    localStorage.setItem(GUEST_PROJECTS_KEY, JSON.stringify(projects.slice(0, 25)));
  } catch {
    // Ignore quota errors in guest local storage
  }
}

export function loadGuestHistory(): ExecutionHistoryRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGuestHistory(records: ExecutionHistoryRecord[]) {
  try {
    localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(records.slice(0, 40)));
  } catch {
    // Ignore quota errors
  }
}

export function loadGuestLearning(): Record<string, LearningProgressRecord> {
  try {
    const raw = localStorage.getItem(GUEST_LEARNING_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export function saveGuestLearning(map: Record<string, LearningProgressRecord>) {
  try {
    localStorage.setItem(GUEST_LEARNING_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

// ---------------------------------------------------------------------------
// Firestore Projects CRUD
// ---------------------------------------------------------------------------
function mapProjectDoc(id: string, data: Record<string, any>): ProjectRecord {
  return {
    id,
    ownerId: data.ownerId || '',
    ownerName: data.ownerName || 'Developer',
    name: data.name || 'Untitled Project',
    description: data.description || '',
    languageId: data.languageId || 'python',
    versionId: typeof data.versionId === 'number' ? data.versionId : 100,
    folder: data.folder || 'General',
    visibility: (data.visibility as ProjectVisibility) || 'private',
    shareToken: data.shareToken || '',
    allowFork: Boolean(data.allowFork),
    isFavorite: Boolean(data.isFavorite),
    isWebProject: Boolean(data.isWebProject),
    files: Array.isArray(data.files) ? data.files : [],
    testCases: Array.isArray(data.testCases) ? data.testCases : [],
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function listUserProjects(uid: string): Promise<ProjectRecord[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapProjectDoc(d.id, d.data()));
  } catch (error) {
    // Fallback without orderBy in case composite index is still building
    try {
      const qFallback = query(collection(db, path), where('ownerId', '==', uid), limit(60));
      const snap = await getDocs(qFallback);
      return snap.docs
        .map((d) => mapProjectDoc(d.id, d.data()))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function getProjectById(projectId: string): Promise<ProjectRecord | null> {
  const path = `projects/${projectId}`;
  try {
    const snap = await getDoc(doc(db, 'projects', projectId));
    if (!snap.exists()) return null;
    return mapProjectDoc(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCloudProject(
  uid: string,
  ownerName: string,
  input: Omit<ProjectRecord, 'id' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt'>
): Promise<ProjectRecord> {
  const id = generateSafeId('proj');
  const path = `projects/${id}`;
  const payload = {
    ownerId: uid,
    ownerName: clampString(ownerName || 'Developer', 100, 'Developer'),
    name: clampString(input.name || 'Untitled Project', 120, 'Untitled Project'),
    description: clampString(input.description || '', 500),
    languageId: clampString(input.languageId || 'python', 40, 'python'),
    versionId: Number.isFinite(input.versionId) ? Math.max(0, Math.min(10000, input.versionId)) : 0,
    folder: clampString(input.folder || 'General', 80),
    visibility: input.visibility || 'private',
    shareToken: clampString(input.shareToken || generateSafeId('sh'), 64),
    allowFork: Boolean(input.allowFork),
    isFavorite: Boolean(input.isFavorite),
    isWebProject: Boolean(input.isWebProject),
    files: sanitizeFiles(input.files),
    testCases: sanitizeTestCases(input.testCases),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'projects', id), payload);
    const now = new Date().toISOString();
    return {
      ...payload,
      id,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudProjectContent(
  projectId: string,
  patch: {
    name: string;
    description: string;
    languageId: string;
    versionId: number;
    folder: string;
    isWebProject: boolean;
    files: ProjectFile[];
    testCases: TestCase[];
  }
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      name: clampString(patch.name || 'Untitled Project', 120, 'Untitled Project'),
      description: clampString(patch.description || '', 500),
      languageId: clampString(patch.languageId || 'python', 40, 'python'),
      versionId: Number.isFinite(patch.versionId) ? Math.max(0, Math.min(10000, patch.versionId)) : 0,
      folder: clampString(patch.folder || 'General', 80),
      isWebProject: Boolean(patch.isWebProject),
      files: sanitizeFiles(patch.files),
      testCases: sanitizeTestCases(patch.testCases),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCloudProjectFavorite(projectId: string, isFavorite: boolean): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      isFavorite: Boolean(isFavorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudProjectSharing(
  projectId: string,
  visibility: ProjectVisibility,
  shareToken: string,
  allowFork: boolean
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      visibility,
      shareToken: clampString(shareToken, 64),
      allowFork: Boolean(allowFork),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudProject(projectId: string): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Execution History
// ---------------------------------------------------------------------------
export async function listUserExecutions(uid: string): Promise<ExecutionHistoryRecord[]> {
  const path = 'executions';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: data.ownerId,
          projectId: data.projectId || '',
          projectName: data.projectName || 'Untitled',
          languageId: data.languageId || 'python',
          languageName: data.languageName || 'Python',
          status: data.status || 'Completed',
          success: Boolean(data.success),
          timeMs: Number(data.timeMs) || 0,
          memoryKb: Number(data.memoryKb) || 0,
          summary: data.summary || '',
          codeSnapshot: data.codeSnapshot || '',
          stdin: data.stdin || '',
          stdout: data.stdout || '',
          stderr: data.stderr || '',
          createdAt: timestampToIso(data.createdAt),
        } as ExecutionHistoryRecord;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudExecutionRecord(
  uid: string,
  record: Omit<ExecutionHistoryRecord, 'id' | 'ownerId' | 'createdAt'>
): Promise<ExecutionHistoryRecord> {
  const id = generateSafeId('exec');
  const path = `executions/${id}`;
  const payload = {
    ownerId: uid,
    projectId: clampString(record.projectId, 128),
    projectName: clampString(record.projectName || 'Untitled', 120, 'Untitled'),
    languageId: clampString(record.languageId || 'python', 40, 'python'),
    languageName: clampString(record.languageName || 'Python', 80, 'Python'),
    status: clampString(record.status || 'Completed', 60, 'Completed'),
    success: Boolean(record.success),
    timeMs: Math.max(0, Math.min(120000, Math.round(Number(record.timeMs) || 0))),
    memoryKb: Math.max(0, Math.min(4194304, Math.round(Number(record.memoryKb) || 0))),
    summary: clampString(record.summary || '', 300),
    codeSnapshot: clampString(record.codeSnapshot || '', 50000),
    stdin: clampString(record.stdin || '', 5000),
    stdout: clampString(record.stdout || '', 20000),
    stderr: clampString(record.stderr || '', 20000),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'executions', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudExecutionRecord(executionId: string): Promise<void> {
  const path = `executions/${executionId}`;
  try {
    await deleteDoc(doc(db, 'executions', executionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Learning Progress
// ---------------------------------------------------------------------------
export async function listUserLearningProgress(uid: string): Promise<Record<string, LearningProgressRecord>> {
  const path = 'learningProgress';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    const map: Record<string, LearningProgressRecord> = {};
    for (const d of snap.docs) {
      const data = d.data();
      map[data.lessonId] = {
        id: d.id,
        ownerId: data.ownerId,
        lessonId: data.lessonId,
        completed: Boolean(data.completed),
        savedCode: data.savedCode || '',
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudLearningProgress(
  uid: string,
  lessonId: string,
  completed: boolean,
  savedCode: string
): Promise<LearningProgressRecord> {
  const id = `${uid}_${lessonId}`.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  const path = `learningProgress/${id}`;
  const docRef = doc(db, 'learningProgress', id);

  try {
    const existing = await getDoc(docRef);
    const now = new Date().toISOString();
    if (existing.exists()) {
      await updateDoc(docRef, {
        completed: Boolean(completed),
        savedCode: clampString(savedCode, 20000),
        updatedAt: serverTimestamp(),
      });
      return {
        id,
        ownerId: uid,
        lessonId,
        completed: Boolean(completed),
        savedCode: clampString(savedCode, 20000),
        createdAt: timestampToIso(existing.data().createdAt),
        updatedAt: now,
      };
    } else {
      await setDoc(docRef, {
        ownerId: uid,
        lessonId: clampString(lessonId, 80),
        completed: Boolean(completed),
        savedCode: clampString(savedCode, 20000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        id,
        ownerId: uid,
        lessonId,
        completed: Boolean(completed),
        savedCode: clampString(savedCode, 20000),
        createdAt: now,
        updatedAt: now,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Platform Settings & Admin Queries
// ---------------------------------------------------------------------------
export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  const path = 'platformSettings/global';
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'global'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      disabledLanguages: Array.isArray(data.disabledLanguages) ? data.disabledLanguages : [],
      maxExecutionsPerMinute: Number(data.maxExecutionsPerMinute) || 30,
      maintenanceMessage: data.maintenanceMessage || '',
      updatedBy: data.updatedBy || '',
      updatedAt: timestampToIso(data.updatedAt),
    };
  } catch {
    return null;
  }
}

export async function savePlatformSettings(
  adminUid: string,
  settings: Omit<PlatformSettings, 'updatedBy' | 'updatedAt'>
): Promise<PlatformSettings> {
  const path = 'platformSettings/global';
  const ref = doc(db, 'platformSettings', 'global');
  const payload = {
    disabledLanguages: (settings.disabledLanguages || []).slice(0, 100),
    maxExecutionsPerMinute: Math.max(1, Math.min(600, Number(settings.maxExecutionsPerMinute) || 30)),
    maintenanceMessage: clampString(settings.maintenanceMessage || '', 300),
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    return {
      ...payload,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listAllUsersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: data.uid || d.id,
        email: data.email || '',
        displayName: data.displayName || 'Developer',
        photoURL: data.photoURL || '',
        role: data.role === 'admin' ? 'admin' : 'user',
        theme: data.theme === 'light' ? 'light' : 'dark',
        editorTheme: data.editorTheme || 'codenova-dark',
        fontSize: Number(data.fontSize) || 14,
        tabSize: Number(data.tabSize) || 2,
        wordWrap: Boolean(data.wordWrap),
        minimap: Boolean(data.minimap),
        recentLanguages: Array.isArray(data.recentLanguages) ? data.recentLanguages : [],
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// ---------------------------------------------------------------------------
// ZIP Project Export
// ---------------------------------------------------------------------------
export async function exportProjectAsZip(project: ProjectRecord): Promise<void> {
  const zip = new JSZip();
  for (const file of project.files) {
    if (!file.isFolder) {
      zip.file(file.path, file.content);
    }
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'codenova-project'}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
