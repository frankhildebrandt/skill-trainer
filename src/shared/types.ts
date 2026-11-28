import type { ProviderConfig } from "./provider";
import type { TranslationKey, TranslationValues } from "./i18n";
import type { Locale } from "./i18n/types";
import type { CursorRunCatalog } from "./cursor-runs";
import type { EditOp, FileEditOp } from "./edit-ops";
import type { RunUsage, TokenUsage } from "./usage";
import type { DraftWorkflow, SkillWorkflow } from "./workflow";
import type { ProjectOverview } from "./manifest/overview";

export type { EditOp, FileEditOp } from "./edit-ops";
export type { DraftWorkflow, ProposalKind, SkillWorkflow } from "./workflow";
export type { FormState, ResolvedRole, RoleRef, TabAssignment, TrainingDefaults, TrainingOverrides, TrainRequest } from "./form-state";
export type { Connection } from "./connection";
export type { SettingsFile } from "./settings";
export type { LoopEvent, SessionEvent, SessionPhase, StepPhase, TrainerEvent } from "./events";
import type { SessionEvent } from "./events";
import type { TrainRequest } from "./form-state";
import type { SettingsFile } from "./settings";

export interface AggregateScore {
  gate: number;
  hard: number;
  soft: number;
  runs: number;
  passes: number;
  /** Mean tool calls of the passing runs; 0 when none passed. */
  toolCalls: number;
}

export interface RunScore {
  hard: number;
  soft: number;
  gate: number;
  verifyExitCode: number | null;
  verifyOutput: string;
  toolCalls: number;
  durationMs: number;
  status: "finished" | "error" | "cancelled";
}

export interface SkillEdit {
  op: EditOp;
  /** Replacement or inserted text. Empty for delete. */
  content: string;
  /** Exact snippet already in the skill. Empty for append. */
  target: string;
  why?: string;
}

export interface SkippedEdit {
  edit: SkillEdit;
  reason: string;
}

interface SkillFileBase {
  path: string;
  executable?: boolean;
}

/** A UTF-8 file of a skill directory; the optimizer may edit it. */
export interface TextSkillFile extends SkillFileBase {
  text: string;
  base64?: never;
}

/** A binary file of a skill directory; it is copied unchanged. */
export interface BinarySkillFile extends SkillFileBase {
  base64: string;
  text?: never;
}

/** One file inside a skill directory, either text or binary. */
export type SkillFile = TextSkillFile | BinarySkillFile;

export interface FileEdit {
  op: FileEditOp;
  path: string;
  content: string;
  target?: string;
  why?: string;
  executable?: boolean;
}

export type AttemptGround = "repo" | "empty";

export interface Trajectory {
  runId: string;
  /** `final` re-measures original and best skill side by side for the report. */
  phase: "baseline" | "train" | "gate" | "slow" | "final";
  /** Training uses the project. The gate can use a fresh empty repository. */
  ground: AttemptGround;
  taskPrompt: string;
  score: RunScore;
  summary: string;
  diffStat: string;
  keptWorkspace: string | null;
  error?: string;
}

export interface StepRecord {
  index: number;
  kind: "baseline" | "step" | "slow";
  reasoning: string;
  applied: SkillEdit[];
  appliedFiles?: FileEdit[];
  skipped: SkippedEdit[];
  selectionBefore: AggregateScore;
  selectionAfter: AggregateScore | null;
  accepted: boolean;
  /** Skill that remains current after this step. */
  skill: string;
}

export interface Rejection {
  edits: SkillEdit[];
  before: AggregateScore;
  after: AggregateScore;
  reasoning: string;
  fileEdits?: FileEdit[];
  /** Held-out runs that rejected this candidate. Empty-repo failures live here. */
  gateRuns: Trajectory[];
}

/** What the training loop measured and kept. */
export interface TrainingResult {
  originalSkill: string;
  bestSkill: string;
  originalFiles: SkillFile[];
  bestFiles: SkillFile[];
  baseline: AggregateScore;
  best: AggregateScore;
  steps: StepRecord[];
  rejected: Rejection[];
  cancelled: boolean;
  error?: string;
  sessionDir: string;
}

/** The provider (connection name) and model one role used. */
export interface RoleSummary {
  provider: string;
  model: string;
}

/** The roles of a session; the target model is absent when only a draft was written. */
export interface SessionRoles {
  target?: RoleSummary;
  optimizer: RoleSummary;
}

/** A finished session as the report shows it: the loop result plus the workflow around it. */
export interface SessionSummary extends TrainingResult {
  workflow: SkillWorkflow;
  /** Present for create and pretrain once the optimizer delivered a draft. */
  draft?: SkillDraft;
  /** True once fine-tuning measured a baseline. */
  fineTuned: boolean;
  /** Tokens and reported costs per agent; absent in summaries written before usage was recorded. */
  usage?: RunUsage[];
  /** Provider and model per role; absent in summaries written before roles had their own connection. */
  roles?: SessionRoles;
}

export type VerifyMode = "command" | "agent";

/** `general`: reusable procedure. `specific`: this assignment may be written into the skill. */
export type SkillScope = "general" | "specific";

export interface OptimizerBudget {
  unlimited: boolean;
  maxEditChars: number;
  maxAddedChars: number;
  maxFileEdits: number;
  maxFileChars: number;
}

export interface SkillDraft {
  kind: DraftWorkflow;
  reasoning: string;
  skill: string;
  files: SkillFile[];
}


export interface AuthStatus {
  state: "logged-in" | "logged-out" | "error";
  email: string | null;
  via: "env" | "login" | "none";
  message?: string;
}

export interface ModelOption {
  id: string;
  label: string;
}

export interface ProjectSkill {
  root: string;
  relative: string;
  name: string;
}

export interface LocalizedLabel {
  key: TranslationKey;
  values?: TranslationValues;
}

export interface TrainerApi {
  loadLocale: () => Promise<Locale>;
  saveLocale: (locale: Locale) => Promise<void>;
  onLocaleChange: (cb: (locale: Locale) => void) => () => void;
  /** Calls back when the app menu asks to show the settings page (⌘, or Ctrl+,). */
  onOpenSettings: (cb: () => void) => () => void;
  authStatus: (provider?: ProviderConfig) => Promise<AuthStatus>;
  authLogin: (provider?: ProviderConfig) => Promise<AuthStatus>;
  listModels: (provider?: ProviderConfig) => Promise<{ models: ModelOption[]; error?: string }>;
  pickSkill: () => Promise<string | null>;
  pickSkillDestination: () => Promise<string | null>;
  pickFolder: () => Promise<string | null>;
  listProjectSkills: (workspacePath: string) => Promise<ProjectSkill[]>;
  /** Skills, scenarios and training status of a project folder. */
  loadProject: (workspacePath: string) => Promise<ProjectOverview>;
  /** Creates the project manifest with defaults taken from the tab's form and its connections. */
  createProjectManifest: (workspacePath: string, settings: SettingsFile) => Promise<ProjectOverview>;
  /** Saves the tab's task and verification as a manifest scenario of its skill. */
  saveScenario: (settings: SettingsFile) => Promise<{ manifestPath: string; scenarioId: string }>;
  /** Goal and task from the model, with the analysis' tokens when the provider reported them. */
  deriveSkillFields: (skillPath: string, model: string, provider?: ProviderConfig) => Promise<{ goal: string; task: string; usage?: TokenUsage }>;
  readSkill: (skillPath: string) => Promise<{
    name: string;
    chars: number;
    preview: string;
    root: string;
    fileCount: number;
    files: string[];
  }>;
  loadSettings: () => Promise<SettingsFile | null>;
  saveSettings: (settings: SettingsFile) => Promise<void>;
  start: (request: TrainRequest, sessionId: string) => Promise<{ sessionDir: string; sessionId: string }>;
  cancel: (sessionId: string) => Promise<void>;
  writeBack: (sessionId: string) => Promise<{ backupPath: string | null; skillPath: string; stateNote: string | null }>;
  openPath: (target: string) => Promise<void>;
  pickCursorRun: (workspacePath: string) => Promise<string | null>;
  listCursorRuns: (scope?: "local" | "cloud") => Promise<CursorRunCatalog>;
  chooseCursorRun: (prompt: string) => Promise<void>;
  cancelCursorRun: () => Promise<void>;
  onEvent: (cb: (event: SessionEvent) => void) => () => void;
}
