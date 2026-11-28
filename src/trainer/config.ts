import { restoreConnection, type Connection } from "../shared/connection";
import { isKnownProvider } from "../shared/provider";
import { DEFAULT_LOCALE, translate, type Locale, type Translate } from "../shared/i18n";
import { isSkillWorkflow } from "../shared/workflow";
import { estimateSession } from "../shared/estimate";
import type { OptimizerBudget, SkillScope, SkillWorkflow, TrainRequest, VerifyMode } from "../shared/types";
import { extraLines } from "./tasks";

export interface NormalizedTrain {
  /** The connection both roles use; separate connections per role follow later. */
  connection: Connection;
  workflow: SkillWorkflow;
  skillName: string;
  skillBrief: string;
  trainAfterDraft: boolean;
  budget: OptimizerBudget;
  runBudget: number | null;
  skillPath: string;
  workspacePath: string;
  /** Project manifest scenario the session is recorded under; empty without one. */
  scenarioId: string;
  task: string;
  extraTasks: string[];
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
  gateOnEmptyRepo: boolean;
  skillScope: SkillScope;
  attemptTimeoutMs: number;
  verifyTimeoutMs: number;
}

/** Validates a training request and turns it into the trainer configuration; errors are in `locale`. */
export function normalizeRequest(request: TrainRequest, locale: Locale = DEFAULT_LOCALE): NormalizedTrain {
  const t: Translate = (key, values) => translate(locale, key, values);
  const connection = sharedConnection(request, t);
  const workflow = request.workflow;
  if (!isSkillWorkflow(workflow)) throw new Error(t("trainer.unknownWorkflow"));
  const trainAfterDraft = workflow === "train" || request.trainAfterDraft !== false;
  const skillName = request.skillName.trim();
  const skillBrief = request.skillBrief.trim();
  const task = request.task.trim();
  const verifyMode = request.verifyMode === "agent" ? "agent" : "command";
  const verifyCommand = request.verifyCommand.trim();
  const skillPath = request.skillPath.trim();
  const workspacePath = request.workspacePath.trim();
  const targetModel = request.target.model.trim();
  const optimizerModel = request.optimizer.model.trim() || targetModel;
  if (!skillPath) {
    throw new Error(workflow === "create" ? t("trainer.chooseDestination") : t("trainer.chooseSkill"));
  }
  if (workflow === "create" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skillName)) {
    throw new Error(t("trainer.invalidSkillName"));
  }
  if (workflow !== "train" && !skillBrief) throw new Error(t("trainer.describeSkill"));
  if (!workspacePath) throw new Error(t("trainer.chooseProject"));
  if (trainAfterDraft) {
    if (!task) throw new Error(t("trainer.missingTask"));
    if (verifyMode === "command" && !verifyCommand) {
      throw new Error(t("trainer.missingCheck"));
    }
    if (!targetModel) throw new Error(t("trainer.chooseTarget"));
  }
  if (!optimizerModel) throw new Error(t("trainer.chooseOptimizer"));

  const steps = positiveInt(request.steps, t("trainer.steps"), t);
  const trainBatch = positiveInt(request.trainBatch, t("trainer.trainingRuns"), t);
  const selectionRepeats = positiveInt(request.selectionRepeats, t("trainer.gateRuns"), t);
  const concurrency = positiveInt(request.concurrency, t("trainer.concurrency"), t);
  const learningRate = positiveInt(request.learningRate, t("trainer.learningRate"), t);
  const attemptTimeoutMin = positiveInt(request.attemptTimeoutMin, t("trainer.attemptTimeout"), t);
  const verifyTimeoutSec = positiveInt(request.verifyTimeoutSec, t("trainer.verifyTimeout"), t);
  const budget = normalizeBudget(request.budget, t);
  const runBudget = request.runBudget === null ? null : positiveInt(request.runBudget, t("trainer.runBudget"), t);
  const extras = extraLines(request.extraTasks);
  const calls = estimateSession({ workflow, trainAfterDraft, verifyMode, steps, trainBatch, selectionRepeats, slowUpdate: Boolean(request.slowUpdate) }).total;
  if (!Number.isSafeInteger(calls)) throw new Error(t("trainer.tooManyRuns"));
  if (runBudget !== null && calls > runBudget) {
    throw new Error(t("trainer.budgetExceeded", { calls, budget: runBudget }));
  }

  return {
    connection,
    workflow, skillName, skillBrief, trainAfterDraft, budget, runBudget,
    skillPath, workspacePath, scenarioId: request.scenarioId?.trim() ?? "", task, extraTasks: extras, verifyMode,
    verifyCommand: verifyMode === "agent" ? "" : verifyCommand,
    targetModel, optimizerModel, steps, trainBatch, selectionRepeats, concurrency, learningRate,
    slowUpdate: Boolean(request.slowUpdate),
    gateOnEmptyRepo: Boolean(request.gateOnEmptyRepo),
    skillScope: request.skillScope === "specific" ? "specific" : "general",
    attemptTimeoutMs: attemptTimeoutMin * 60_000,
    verifyTimeoutMs: verifyTimeoutSec * 1000,
  };
}

/** The one connection both roles use, without unknown fields; refuses unknown kinds and separate connections. */
function sharedConnection(request: TrainRequest, t: Translate): Connection {
  const { target, optimizer } = request;
  if (!isKnownProvider(target.connection) || !isKnownProvider(optimizer.connection)) throw new Error(t("trainer.unknownProvider"));
  if (target.connection.id !== optimizer.connection.id) throw new Error(t("trainer.separateConnections"));
  return restoreConnection(target.connection);
}

function positiveInt(value: number, label: string, t: Translate): number {
  if (!Number.isSafeInteger(value) || value < 1) throw new Error(t("trainer.positiveInteger", { label }));
  return value;
}

/** The optimizer edit budget; every limit must be a positive integer. */
function normalizeBudget(budget: OptimizerBudget, t: Translate): OptimizerBudget {
  return {
    unlimited: budget.unlimited === true,
    maxEditChars: positiveInt(budget.maxEditChars, t("trainer.editChars"), t),
    maxAddedChars: positiveInt(budget.maxAddedChars, t("trainer.addedChars"), t),
    maxFileEdits: positiveInt(budget.maxFileEdits, t("trainer.fileEdits"), t),
    maxFileChars: positiveInt(budget.maxFileChars, t("trainer.fileChars"), t),
  };
}
