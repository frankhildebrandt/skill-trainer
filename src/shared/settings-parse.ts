import { DEFAULT_RUN_BUDGET, restoreBudget } from "./budget";
import { connectionFor, restoreConnections, type Connection } from "./connection";
import type { RoleRef, TabAssignment, TrainingDefaults } from "./form-state";
import { asRecord, filledText, finiteNumber, type JsonRecord } from "./json-values";
import { describeProvider } from "./provider";
import { DEFAULT_TAB, DEFAULT_TRAINING, SETTINGS_VERSION, type SettingsFile } from "./settings";
import { isSkillWorkflow } from "./workflow";

/**
 * Reads a record in the current layout. Missing or invalid values get their defaults,
 * unknown fields are dropped, and roles always point to an existing connection.
 */
export function parseSettings(record: JsonRecord): SettingsFile {
  const connections = restoreConnections(record.connections);
  return {
    version: SETTINGS_VERSION,
    connections,
    defaults: parseTraining(asRecord(record.defaults)),
    tab: parseTab(asRecord(record.tab), connections),
  };
}

function parseTraining(record: JsonRecord): TrainingDefaults {
  const number = (key: keyof TrainingDefaults, fallback: number) => finiteNumber(record[key]) ?? fallback;
  return {
    budget: restoreBudget(record.budget),
    runBudget: record.runBudget === null ? null : number("runBudget", DEFAULT_RUN_BUDGET),
    steps: number("steps", DEFAULT_TRAINING.steps),
    trainBatch: number("trainBatch", DEFAULT_TRAINING.trainBatch),
    selectionRepeats: number("selectionRepeats", DEFAULT_TRAINING.selectionRepeats),
    concurrency: number("concurrency", DEFAULT_TRAINING.concurrency),
    learningRate: number("learningRate", DEFAULT_TRAINING.learningRate),
    slowUpdate: typeof record.slowUpdate === "boolean" ? record.slowUpdate : DEFAULT_TRAINING.slowUpdate,
    attemptTimeoutMin: number("attemptTimeoutMin", DEFAULT_TRAINING.attemptTimeoutMin),
    verifyTimeoutSec: number("verifyTimeoutSec", DEFAULT_TRAINING.verifyTimeoutSec),
  };
}

function parseTab(record: JsonRecord, connections: readonly Connection[]): TabAssignment {
  const text = (key: keyof TabAssignment) => filledText(record[key]) ?? "";
  return {
    workflow: isSkillWorkflow(record.workflow) ? record.workflow : DEFAULT_TAB.workflow,
    skillName: text("skillName"),
    skillBrief: text("skillBrief"),
    trainAfterDraft: record.trainAfterDraft !== false,
    skillPath: text("skillPath"),
    workspacePath: text("workspacePath"),
    scenarioId: text("scenarioId").trim(),
    task: text("task"),
    extraTasks: typeof record.extraTasks === "string" ? record.extraTasks : DEFAULT_TAB.extraTasks,
    verifyMode: record.verifyMode === "agent" ? "agent" : "command",
    verifyCommand: text("verifyCommand"),
    gateOnEmptyRepo: record.gateOnEmptyRepo === true,
    skillScope: record.skillScope === "specific" ? "specific" : "general",
    target: parseRole(asRecord(record.target), connections),
    optimizer: parseRole(asRecord(record.optimizer), connections),
  };
}

/** A role on its saved connection, or on the first one; a blank model becomes the provider's default. */
function parseRole(record: JsonRecord, connections: readonly Connection[]): RoleRef {
  const connection = connectionFor(connections, typeof record.connectionId === "string" ? record.connectionId : "");
  const fallbackModel = describeProvider(connection.kind).defaultModel?.id ?? "";
  return { connectionId: connection.id, model: filledText(record.model) ?? fallbackModel };
}
