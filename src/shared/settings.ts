import { presetConnection, type Connection } from "./connection";
import { DEFAULT_BUDGET, DEFAULT_RUN_BUDGET } from "./budget";
import type { FormState, TabAssignment, TrainingDefaults } from "./form-state";
import { CURSOR_DEFAULT_MODEL } from "./provider";

/** Version of the `settings.json` layout; older layouts are migrated by restoreSettings. */
export const SETTINGS_VERSION = 2;

/** The layout of `settings.json`: app-wide connections, training defaults and the last tab's assignment. */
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

/** The assignment of a fresh install: nothing chosen yet, both roles on Cursor. */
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
};

/** The settings of a fresh install. */
export const DEFAULT_SETTINGS: SettingsFile = {
  version: SETTINGS_VERSION,
  connections: [CURSOR],
  defaults: DEFAULT_TRAINING,
  tab: DEFAULT_TAB,
};

/** The form a tab starts from: the saved assignment with the training defaults. */
export function formFromSettings(settings: SettingsFile): FormState {
  return { ...settings.tab, ...settings.defaults };
}

/**
 * The settings to save for a tab's form. Until the app has its own settings page, the
 * form's training values become the defaults, so the next start shows the same form.
 */
export function settingsFromForm(connections: Connection[], form: FormState): SettingsFile {
  return { version: SETTINGS_VERSION, connections, defaults: trainingOf(form), tab: assignmentOf(form) };
}

/** True when the assignment names a skill, a project or a task, i.e. is worth restoring. */
export function settingsHaveWork(tab: TabAssignment): boolean {
  return Boolean(tab.skillPath.trim() || tab.workspacePath.trim() || tab.task.trim());
}

function trainingOf(form: FormState): TrainingDefaults {
  const { budget, runBudget, steps, trainBatch, selectionRepeats, concurrency, learningRate, slowUpdate, attemptTimeoutMin, verifyTimeoutSec } = form;
  return { budget, runBudget, steps, trainBatch, selectionRepeats, concurrency, learningRate, slowUpdate, attemptTimeoutMin, verifyTimeoutSec };
}

function assignmentOf(form: FormState): TabAssignment {
  const { workflow, skillName, skillBrief, trainAfterDraft, skillPath, workspacePath, scenarioId, task, extraTasks,
    verifyMode, verifyCommand, gateOnEmptyRepo, skillScope, target, optimizer } = form;
  return { workflow, skillName, skillBrief, trainAfterDraft, skillPath, workspacePath, scenarioId, task, extraTasks,
    verifyMode, verifyCommand, gateOnEmptyRepo, skillScope, target, optimizer };
}
