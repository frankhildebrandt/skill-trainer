import { presetConnection, unusedId, type Connection } from "../connection";
import type { FormState, RoleRef, TrainingDefaults } from "../form-state";
import { describeProvider, type ProviderKind } from "../provider";
import { trainingOf } from "../settings";
import { overridesAgainst } from "../training-overrides";
import type { ResolvedScenario } from "./resolve";
import type { ManifestProvider } from "./types";

/** A filled settings form and the app's connections, extended when the form needs a new one. */
export interface AppliedForm {
  form: FormState;
  connections: Connection[];
}

/**
 * The settings panel for training one scenario of a skill. The scenario decides task,
 * verification and everything the manifest pins; settings the manifest leaves open keep
 * the values of `base`, the form the user last worked with. Training values that differ from
 * the app's `defaults` become the form's overrides. A pinned provider moves both roles to a
 * matching connection, which is created when the app has none.
 */
export function applyScenario(
  base: FormState,
  defaults: TrainingDefaults,
  connections: Connection[],
  scenario: ResolvedScenario,
  paths: { workspace: string; skillRoot: string },
): AppliedForm {
  const { settings } = scenario;
  const pinned = settings.target?.provider ? connectionOf(connections, settings.target.provider) : null;
  const roles = pinned ? pinnedRoles(base, pinned.connection, scenario) : openRoles(base, scenario);
  const form: FormState = {
    ...base,
    ...roles,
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
  return { form: { ...form, overrides: overridesAgainst(defaults, trainingOf(form)) }, connections: pinned?.connections ?? connections };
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

/** The provider kind a manifest names, whether written as a bare kind or with endpoint details. */
export function providerKindOf(provider: ManifestProvider): ProviderKind {
  return typeof provider === "string" ? provider : provider.kind;
}

/** Both roles keep their connections; only models the manifest names change. */
function openRoles(base: FormState, scenario: ResolvedScenario): { target: RoleRef; optimizer: RoleRef } {
  const { target, optimizer } = scenario.settings;
  return {
    target: { ...base.target, model: target?.model ?? base.target.model },
    optimizer: { ...base.optimizer, model: optimizer?.model ?? base.optimizer.model },
  };
}

/**
 * Both roles on the pinned connection. A role that already used it keeps its model; a role
 * that came from another connection gets the manifest's model or the provider's default.
 */
function pinnedRoles(base: FormState, connection: Connection, scenario: ResolvedScenario): { target: RoleRef; optimizer: RoleRef } {
  const { target, optimizer } = scenario.settings;
  const fallback = describeProvider(connection.kind).defaultModel?.id ?? "";
  const kept = (role: RoleRef) => (role.connectionId === connection.id ? role.model : undefined);
  const targetModel = target?.model ?? kept(base.target) ?? fallback;
  return {
    target: { connectionId: connection.id, model: targetModel },
    optimizer: { connectionId: connection.id, model: optimizer?.model ?? kept(base.optimizer) ?? targetModel },
  };
}

/**
 * The connection a manifest provider means: the first of its kind whose endpoint matches the
 * details the manifest gives, or a new one from the provider's preset with those details.
 */
function connectionOf(connections: Connection[], provider: ManifestProvider): { connections: Connection[]; connection: Connection } {
  const wanted = typeof provider === "string" ? { kind: provider } : provider;
  const matches = (connection: Connection) => connection.kind === wanted.kind
    && (wanted.baseUrl === undefined || connection.baseUrl === wanted.baseUrl)
    && (wanted.apiKeyEnv === undefined || connection.apiKeyEnv === wanted.apiKeyEnv);
  const existing = connections.find(matches);
  if (existing) return { connections, connection: existing };
  const preset = presetConnection(wanted.kind, unusedId(connections, wanted.kind));
  const connection = { ...preset, baseUrl: wanted.baseUrl ?? preset.baseUrl, apiKeyEnv: wanted.apiKeyEnv ?? preset.apiKeyEnv };
  return { connections: [...connections, connection], connection };
}
