export type LanguageCategory = 'popular' | 'web' | 'scripting' | 'database';

export type ExecutionMode = 'judge0' | 'web-preview' | 'editor-only' | 'unavailable';

export interface LanguageVersion {
  id: number; // Judge0 language ID (0 when not Judge0)
  label: string;
}

export interface LanguageDefinition {
  id: string;
  name: string;
  shortName: string;
  category: LanguageCategory;
  extension: string;
  defaultFileName: string;
  monacoLanguage: string;
  executionMode: ExecutionMode;
  availabilityNote: string;
  supportsMultiFile: boolean;
  versions: LanguageVersion[];
  defaultVersionId: number;
  description: string;
  useCases: string[];
  accentColor: string;
  docsUrl: string;
  starterCode: string;
  sampleStdin?: string;
}

export interface ProjectFile {
  id: string;
  path: string;
  name: string;
  content: string;
  isFolder?: boolean;
}

export interface TestCase {
  id: string;
  name: string;
  stdin: string;
  expectedOutput: string;
}

export interface TestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  status: string;
  expectedOutput: string;
  actualOutput: string;
  stderr: string;
  compileOutput: string;
  timeMs: number;
  memoryKb: number;
}

export type ProjectVisibility = 'private' | 'public' | 'unlisted';

export interface ProjectRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  description: string;
  languageId: string;
  versionId: number;
  folder: string;
  visibility: ProjectVisibility;
  shareToken: string;
  allowFork: boolean;
  isFavorite: boolean;
  isWebProject: boolean;
  files: ProjectFile[];
  testCases: TestCase[];
  createdAt: string;
  updatedAt: string;
  isLocalGuest?: boolean;
}

export interface ParsedDiagnostic {
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning';
}

export interface ExecutionResult {
  token: string;
  statusId: number;
  status: string;
  success: boolean;
  stdout: string;
  stderr: string;
  compileOutput: string;
  message: string;
  timeMs: number;
  memoryKb: number;
  exitCode: number | null;
  diagnostics: ParsedDiagnostic[];
  multiFileUsed: boolean;
}

export interface ExecutionHistoryRecord {
  id: string;
  ownerId: string;
  projectId: string;
  projectName: string;
  languageId: string;
  languageName: string;
  status: string;
  success: boolean;
  timeMs: number;
  memoryKb: number;
  summary: string;
  codeSnapshot: string;
  stdin: string;
  stdout: string;
  stderr: string;
  createdAt: string;
}

export type EditorThemeId = 'codenova-dark' | 'vs-dark' | 'light' | 'hc-black';

export interface UserPreferences {
  theme: 'dark' | 'light';
  editorTheme: EditorThemeId;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  minimap: boolean;
  recentLanguages: string[];
}

export interface UserProfile extends UserPreferences {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  createdAt: string;
  updatedAt: string;
}

export interface LearningProgressRecord {
  id: string;
  ownerId: string;
  lessonId: string;
  completed: boolean;
  savedCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface TutorialLesson {
  id: string;
  title: string;
  languageId: string;
  level: 'Beginner' | 'Intermediate' | 'Practice';
  duration: string;
  summary: string;
  explanation: string[];
  code: string;
  sampleStdin?: string;
  exercisePrompt?: string;
  testCases?: TestCase[];
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  languageId: string;
  category: 'Starter' | 'Multi-File' | 'Web' | 'Algorithms' | 'Database';
  isWebProject: boolean;
  files: Omit<ProjectFile, 'id'>[];
  testCases?: Omit<TestCase, 'id'>[];
}

export interface PlatformSettings {
  disabledLanguages: string[];
  maxExecutionsPerMinute: number;
  maintenanceMessage: string;
  updatedBy: string;
  updatedAt: string;
}

export interface SystemStatus {
  service: string;
  startedAt: string;
  uptimeSeconds: number;
  executionEngine: {
    provider: string;
    endpoint: string;
    online: boolean;
    latencyMs: number;
    liveLanguageCount: number;
    authConfigured: boolean;
    error: string | null;
  };
  aiEngine: {
    provider: string;
    configured: boolean;
  };
  quotas: {
    executionRateLimitPerMin: number;
    aiRateLimitPerMin: number;
    maxPayloadKb: number;
    defaultCpuLimitSeconds: number;
    defaultMemoryLimitMb: number;
  };
  metrics: {
    totalExecutions: number;
    failedExecutions: number;
    totalAiRequests: number;
    failedAiRequests: number;
    rateLimitHits: number;
    recentErrors: {
      timestamp: string;
      endpoint: string;
      message: string;
      languageId?: number | string;
    }[];
  };
}

export type AppView =
  | 'dashboard'
  | 'compiler'
  | 'languages'
  | 'projects'
  | 'ai-assistant'
  | 'learning'
  | 'history'
  | 'admin';

export type ExperienceEdition = 'normal' | 'founder';

export type EntryStage = 'welcome' | 'code-entry' | 'founder-reveal' | 'app';

export interface FounderDedication {
  name: string;
  title: string;
  badge: string;
  welcomeLine: string;
  message: string;
}

export interface GeneratedProjectFile {
  path: string;
  content: string;
  responsibility: string;
}

export interface GeneratedProjectPayload {
  projectName: string;
  description: string;
  languageId: string;
  isWebProject: boolean;
  summary: string;
  files: GeneratedProjectFile[];
  testCases: { name: string; stdin: string; expectedOutput: string }[];
}

