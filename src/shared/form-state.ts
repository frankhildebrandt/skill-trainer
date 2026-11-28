import type { Connection } from "./connection";
import type { OptimizerBudget, SkillScope, VerifyMode } from "./types";
import type { SkillWorkflow } from "./workflow";

/** Which connection and model a role (target model or optimizer) uses. */
export interface RoleRef {
  connectionId: string;
  model: string;
}

/** A role with its connection resolved, as sent to the backend and recorded in a session. */
export interface ResolvedRole {
  connection: Connection;
  model: string;
}

/** Training values with sensible defaults that a tab may adjust. */
export interface TrainingDefaults {
  budget: OptimizerBudget;
  /** null disables the run-count cap; finite sessions still use steps and batches. */
  runBudget: number | null;
  steps: number;
  trainBatch: number;
  selectionRepeats: number;
  concurrency: number;
  learningRate: number;
  slowUpdate: boolean;
  attemptTimeoutMin: number;
  verifyTimeoutSec: number;
}

/** The training values a tab sets itself instead of the defaults; a missing field follows the default. */
export type TrainingOverrides = Partial<TrainingDefaults>;

/** The assignment of one training tab: what to train, where, how to check it, and with which roles. */
export interface TabAssignment {
  workflow: SkillWorkflow;
  skillName: string;
  skillBrief: string;
  trainAfterDraft: boolean;
  skillPath: string;
  workspacePath: string;
  /** ID of the project manifest scenario this tab trains; empty for a training without one. */
  scenarioId: string;
  task: string;
  extraTasks: string;
  /** `command`: the user supplies the shell command. `agent`: the target model writes a check script first. */
  verifyMode: VerifyMode;
  verifyCommand: string;
  /** Train in the project folder. Score baseline and gate in a fresh empty git repo. */
  gateOnEmptyRepo: boolean;
  /** Whether the optimizer should keep the skill reusable or fit it to this assignment. */
  skillScope: SkillScope;
  target: RoleRef;
  optimizer: RoleRef;
  /** Deviations from the app-wide training defaults; empty when the tab follows them all. */
  overrides: TrainingOverrides;
}

/** A tab's assignment together with the training values it uses: its overrides laid over the defaults. */
export type FormState = TabAssignment & TrainingDefaults;

/**
 * A training request at the IPC boundary: a resolved form whose roles carry their connections.
 * A request need not belong to a manifest scenario.
 */
export type TrainRequest = Omit<FormState, "target" | "optimizer" | "scenarioId" | "overrides"> & {
  scenarioId?: string;
  target: ResolvedRole;
  optimizer: ResolvedRole;
};
