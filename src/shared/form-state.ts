import type { ProviderConfig } from "./provider";
import type { OptimizerBudget, SkillScope, VerifyMode } from "./types";
import type { SkillWorkflow } from "./workflow";

/** Every field of the settings panel: what restoreSettings yields and what the renderer edits and sends. */
export interface FormState {
  provider: ProviderConfig;
  workflow: SkillWorkflow;
  skillName: string;
  skillBrief: string;
  trainAfterDraft: boolean;
  budget: OptimizerBudget;
  /** null disables the run-count cap; finite sessions still use steps and batches. */
  runBudget: number | null;
  skillPath: string;
  workspacePath: string;
  /** ID of the project manifest scenario this form trains; empty for a training without one. */
  scenarioId: string;
  task: string;
  extraTasks: string;
  /** `command`: the user supplies the shell command. `agent`: the target model writes a check script first. */
  verifyMode: VerifyMode;
  verifyCommand: string;
  targetModel: string;
  optimizerModel: string;
  steps: number;
  trainBatch: number;
  selectionRepeats: number;
  concurrency: number;
  learningRate: number;
  slowUpdate: boolean;
  /** Train in the project folder. Score baseline and gate in a fresh empty git repo. */
  gateOnEmptyRepo: boolean;
  /** Whether the optimizer should keep the skill reusable or fit it to this assignment. */
  skillScope: SkillScope;
  attemptTimeoutMin: number;
  verifyTimeoutSec: number;
}

/** Fields that settings and session requests written by older versions may lack. */
type LegacyOptional = "provider" | "workflow" | "skillName" | "skillBrief" | "trainAfterDraft" | "budget" | "runBudget" | "skillScope" | "scenarioId";

/** A training request at the IPC boundary: a FormState, or an older one without the newer fields. */
export type TrainRequest = Omit<FormState, LegacyOptional> & Partial<Pick<FormState, LegacyOptional>>;
