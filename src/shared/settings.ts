import { presetConnection, type Connection } from "./connection";
import { DEFAULT_BUDGET, DEFAULT_RUN_BUDGET } from "./budget";
import type { FormState, TabAssignment, TrainingDefaults } from "./form-state";
import { CURSOR_DEFAULT_MODEL } from "./provider";
import { resolveTraining } from "./training-overrides";

/** Version of the `settings.json` layout; older layouts are migrated by restoreSettings. */
export const SETTINGS_VERSION = 2;

/**
 * The layout of `settings.json`: app-wide connections, training defaults and the last tab's
 * assignment. The assignment's `overrides` were added later as an optional field, so files
 * without it stay version 2.
 */
export interface SettingsFile {
  version: typeof SETTINGS_VERSION;
  connections: Connection[];
  defaults: TrainingDefaults;
  tab: TabAssignment;
}

const CURSOR = presetConnection("cursor");

/** Training values of a fresh install; also the fallback for every missing saved value. */
export const DEFAULT_TRAINING: TrainingDefaults = {
  budget: DEFAULT_BUDGET,
  runBudget: DEFAULT_RUN_BUDGET,
  steps: 2,
  trainBatch: 2,
  selectionRepeats: 3,
  concurrency: 2,
  learningRate: 3,
  slowUpdate: true,
  attemptTimeoutMin: 12,
  verifyTimeoutSec: 180,
};

/** The assignment of a fresh install: nothing chosen yet, both roles on Cursor, no own training values. */
export const DEFAULT_TAB: TabAssignment = {
  workflow: "train",
  skillName: "",
  skillBrief: "",
  trainAfterDraft: true,
  skillPath: "",
  workspacePath: "",
  scenarioId: "",
  task: "",
  extraTasks: "",
  verifyMode: "command",
  verifyCommand: "",
  gateOnEmptyRepo: false,
  skillScope: "general",
  target: { connectionId: CURSOR.id, model: CURSOR_DEFAULT_MODEL.id },
  optimizer: { connectionId: CURSOR.id, model: CURSOR_DEFAULT_MODEL.id },
  overrides: {},
};

/** The settings of a fresh install. */
export const DEFAULT_SETTINGS: SettingsFile = {
  version: SETTINGS_VERSION,
  connections: [CURSOR],
  defaults: DEFAULT_TRAINING,
  tab: DEFAULT_TAB,
};

/** The form of the saved tab: its assignment with the training values it uses. */
export function formFromSettings(settings: SettingsFile): FormState {
  return resolveForm(settings.tab, settings.defaults);
}

/** A tab's assignment with its overrides laid over the training defaults. */
export function resolveForm(tab: TabAssignment, defaults: TrainingDefaults): FormState {
  return { ...assignmentOf(tab), ...resolveTraining(defaults, tab.overrides) };
}

/** The settings to save: the app-wide connections and defaults with one tab's assignment. */
export function settingsFile(connections: Connection[], defaults: TrainingDefaults, tab: TabAssignment): SettingsFile {
  return { version: SETTINGS_VERSION, connections, defaults: trainingOf(defaults), tab: assignmentOf(tab) };
}

/** True when the assignment names a skill, a project or a task, i.e. is worth restoring. */
export function settingsHaveWork(tab: TabAssignment): boolean {
  return Boolean(tab.skillPath.trim() || tab.workspacePath.trim() || tab.task.trim());
}

/** Only the training values of a form or defaults object. */
export function trainingOf(values: TrainingDefaults): TrainingDefaults {
  const { budget, runBudget, steps, trainBatch, selectionRepeats, concurrency, learningRate, slowUpdate, attemptTimeoutMin, verifyTimeoutSec } = values;
  return { budget, runBudget, steps, trainBatch, selectionRepeats, concurrency, learningRate, slowUpdate, attemptTimeoutMin, verifyTimeoutSec };
}

/** Only the assignment fields of a form, without its resolved training values. */
export function assignmentOf(tab: TabAssignment): TabAssignment {
  const { workflow, skillName, skillBrief, trainAfterDraft, skillPath, workspacePath, scenarioId, task, extraTasks,
    verifyMode, verifyCommand, gateOnEmptyRepo, skillScope, target, optimizer, overrides } = tab;
  return { workflow, skillName, skillBrief, trainAfterDraft, skillPath, workspacePath, scenarioId, task, extraTasks,
    verifyMode, verifyCommand, gateOnEmptyRepo, skillScope, target, optimizer, overrides };
}
