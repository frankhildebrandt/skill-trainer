import { describeProvider, restoreProvider, type ProviderConfig } from "../provider";
import type { FormState } from "../form-state";
import type { ResolvedScenario } from "./resolve";
import type { ManifestProvider } from "./schema";

/**
 * The settings panel for training one scenario of a skill. The scenario decides task,
 * verification and everything the manifest pins; settings the manifest leaves open keep
 * the values of `base`, the form the user last worked with.
 */
export function applyScenario(base: FormState, scenario: ResolvedScenario, paths: { workspace: string; skillRoot: string }): FormState {
  const { settings } = scenario;
  const provider = settings.target?.provider ? providerConfig(settings.target.provider) : base.provider;
  const kept = provider.kind === base.provider.kind;
  const fallback = describeProvider(provider.kind).defaultModel?.id ?? "";
  const targetModel = settings.target?.model ?? (kept ? base.targetModel : fallback);
  return {
    ...base,
    provider,
    workflow: "train",
    skillName: "",
    skillBrief: scenario.brief,
    workspacePath: paths.workspace,
    skillPath: paths.skillRoot,
    scenarioId: scenario.id,
    task: scenario.task,
    extraTasks: (scenario.extraTasks ?? []).join("\n"),
    verifyMode: "command" in scenario.verify ? "command" : "agent",
    verifyCommand: "command" in scenario.verify ? scenario.verify.command : "",
    gateOnEmptyRepo: scenario.gateOnEmptyRepo ?? false,
    skillScope: settings.scope ?? base.skillScope,
    targetModel,
    optimizerModel: settings.optimizer?.model ?? (kept ? base.optimizerModel : targetModel),
    steps: settings.training?.steps ?? base.steps,
    trainBatch: settings.training?.batch ?? base.trainBatch,
    selectionRepeats: settings.training?.gateRepeats ?? base.selectionRepeats,
    concurrency: settings.training?.concurrency ?? base.concurrency,
    learningRate: settings.training?.learningRate ?? base.learningRate,
    slowUpdate: settings.training?.slowUpdate ?? base.slowUpdate,
    runBudget: settings.training?.runBudget !== undefined ? settings.training.runBudget : base.runBudget,
    attemptTimeoutMin: settings.timeouts?.attemptMin ?? base.attemptTimeoutMin,
    verifyTimeoutSec: settings.timeouts?.verifySec ?? base.verifyTimeoutSec,
    budget: { ...base.budget, ...settings.budget },
  };
}

/** The provider kind a manifest names, whether written as a bare kind or with endpoint details. */
export function providerKindOf(provider: ManifestProvider): ProviderConfig["kind"] {
  return typeof provider === "string" ? provider : provider.kind;
}

function providerConfig(provider: ManifestProvider): ProviderConfig {
  return restoreProvider(typeof provider === "string" ? { kind: provider } : provider);
}

/**
 * The settings panel for setting up a skill that has no scenario yet: the skill is selected for
 * fine-tuning, and task, check and scenario ID of `base` are cleared because they belong to
 * another skill.
 */
export function setupForm(base: FormState, paths: { workspace: string; skillRoot: string }): FormState {
  return {
    ...base,
    workflow: "train",
    skillName: "",
    skillBrief: "",
    workspacePath: paths.workspace,
    skillPath: paths.skillRoot,
    scenarioId: "",
    task: "",
    extraTasks: "",
    verifyCommand: "",
  };
}
