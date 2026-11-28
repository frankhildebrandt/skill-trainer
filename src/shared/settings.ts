import { CURSOR_DEFAULT_MODEL, describeProvider, restoreProvider } from "./provider";
import type { FormState } from "./types";
import { DEFAULT_BUDGET, DEFAULT_RUN_BUDGET, restoreBudget } from "./budget";
import { isSkillWorkflow } from "./workflow";

/** The settings panel of a fresh install; also the fallback for every missing saved field. */
export const DEFAULT_SETTINGS: FormState = {
  provider: { kind: "cursor" },
  workflow: "train",
  skillName: "",
  skillBrief: "",
  trainAfterDraft: true,
  budget: DEFAULT_BUDGET,
  runBudget: DEFAULT_RUN_BUDGET,
  skillPath: "",
  workspacePath: "",
  scenarioId: "",
  task: "",
  extraTasks: "",
  verifyMode: "command",
  verifyCommand: "",
  targetModel: CURSOR_DEFAULT_MODEL.id,
  optimizerModel: CURSOR_DEFAULT_MODEL.id,
  steps: 2,
  trainBatch: 2,
  selectionRepeats: 3,
  concurrency: 2,
  learningRate: 3,
  slowUpdate: true,
  gateOnEmptyRepo: false,
  skillScope: "general",
  attemptTimeoutMin: 12,
  verifyTimeoutSec: 180,
};

/**
 * Turns a saved form or an older session `request.json` back into the settings panel.
 * Fields renamed since then (`auftrag` → `task`, millisecond timeouts) are migrated.
 */
export function restoreSettings(raw: unknown): FormState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const provider = restoreProvider(record.provider);
  const defaultModel = describeProvider(provider.kind).defaultModel?.id ?? "";
  const extra = record.extraTasks;
  const extraTasks = Array.isArray(extra)
    ? extra.filter((line): line is string => typeof line === "string" && line.trim().length > 0).join("\n")
    : typeof extra === "string"
      ? extra
      : DEFAULT_SETTINGS.extraTasks;

  return {
    provider,
    workflow: isSkillWorkflow(record.workflow) ? record.workflow : "train",
    skillName: text(record.skillName, ""),
    skillBrief: text(record.skillBrief, ""),
    trainAfterDraft: record.trainAfterDraft !== false,
    budget: restoreBudget(record.budget),
    runBudget: record.runBudget === null ? null : numberOr(record.runBudget, DEFAULT_RUN_BUDGET),
    skillPath: text(record.skillPath, ""),
    workspacePath: text(record.workspacePath, ""),
    scenarioId: text(record.scenarioId, "").trim(),
    task: text(record.task, text(record.auftrag, "")),
    extraTasks,
    verifyMode: record.verifyMode === "agent" ? "agent" : "command",
    verifyCommand: text(record.verifyCommand, ""),
    targetModel: text(record.targetModel, defaultModel),
    optimizerModel: text(record.optimizerModel, defaultModel),
    steps: numberOr(record.steps, DEFAULT_SETTINGS.steps),
    trainBatch: numberOr(record.trainBatch, DEFAULT_SETTINGS.trainBatch),
    selectionRepeats: numberOr(record.selectionRepeats, DEFAULT_SETTINGS.selectionRepeats),
    concurrency: numberOr(record.concurrency, DEFAULT_SETTINGS.concurrency),
    learningRate: numberOr(record.learningRate, DEFAULT_SETTINGS.learningRate),
    slowUpdate: typeof record.slowUpdate === "boolean" ? record.slowUpdate : DEFAULT_SETTINGS.slowUpdate,
    gateOnEmptyRepo: record.gateOnEmptyRepo === true,
    skillScope: record.skillScope === "specific" ? "specific" : "general",
    attemptTimeoutMin: minutes(record),
    verifyTimeoutSec: seconds(record),
  };
}

/** True when the form names a skill, a project or a task, i.e. is worth restoring. */
export function settingsHaveWork(settings: FormState): boolean {
  return Boolean(settings.skillPath.trim() || settings.workspacePath.trim() || settings.task.trim());
}

function minutes(record: Record<string, unknown>): number {
  if (typeof record.attemptTimeoutMin === "number" && Number.isFinite(record.attemptTimeoutMin)) {
    return record.attemptTimeoutMin;
  }
  if (typeof record.attemptTimeoutMs === "number" && Number.isFinite(record.attemptTimeoutMs)) {
    return Math.max(1, Math.round(record.attemptTimeoutMs / 60_000));
  }
  return DEFAULT_SETTINGS.attemptTimeoutMin;
}

function seconds(record: Record<string, unknown>): number {
  if (typeof record.verifyTimeoutSec === "number" && Number.isFinite(record.verifyTimeoutSec)) {
    return record.verifyTimeoutSec;
  }
  if (typeof record.verifyTimeoutMs === "number" && Number.isFinite(record.verifyTimeoutMs)) {
    return Math.max(1, Math.round(record.verifyTimeoutMs / 1000));
  }
  return DEFAULT_SETTINGS.verifyTimeoutSec;
}

function text(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
