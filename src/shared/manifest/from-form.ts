import { connectionFor, type Connection } from "../connection";
import { extraLines } from "../extra-lines";
import type { FormState, TabAssignment } from "../form-state";
import { describeProvider } from "../provider";
import type { ScenarioFields } from "./scenario-fields";
import type { ManifestProvider, ManifestSettings, ManifestSource } from "./types";

/** Task, extra tasks and verification as the settings panel currently holds them. */
export function fieldsOfForm(form: Pick<TabAssignment, "task" | "extraTasks" | "verifyMode" | "verifyCommand" | "gateOnEmptyRepo">): ScenarioFields {
  return {
    task: form.task.trim(),
    extraTasks: extraLines(form.extraTasks),
    verifyMode: form.verifyMode,
    verifyCommand: form.verifyMode === "command" ? form.verifyCommand.trim() : "",
    gateOnEmptyRepo: form.gateOnEmptyRepo,
  };
}

/**
 * Project defaults for a new manifest: the target's provider and model, the optimizer's model
 * and the loop sizes of the settings panel.
 */
export function defaultsOfForm(form: FormState, connections: readonly Connection[]): ManifestSettings {
  const target = form.target.model.trim();
  const optimizer = form.optimizer.model.trim();
  return {
    target: { provider: manifestProvider(connectionFor(connections, form.target.connectionId)), ...(target ? { model: target } : {}) },
    ...(optimizer ? { optimizer: { model: optimizer } } : {}),
    training: {
      steps: form.steps,
      batch: form.trainBatch,
      gateRepeats: form.selectionRepeats,
      concurrency: form.concurrency,
    },
  };
}

/**
 * Sources for a new manifest: the parent folder of every skill. Empty when a skill lies at the
 * top level, because then only the whole project contains them all.
 */
export function sourcesOfSkills(keys: string[]): ManifestSource[] {
  const parents = new Set(keys.map((key) => (key.includes("/") ? key.slice(0, key.lastIndexOf("/")) : "")));
  if (parents.has("")) return [];
  return [...parents].sort().map((path) => ({ path }));
}

/** The connection's provider as a bare kind, or with endpoint details where they differ from the presets. */
function manifestProvider(connection: Connection): ManifestProvider {
  const preset = describeProvider(connection.kind);
  const baseUrl = connection.baseUrl.trim();
  const apiKeyEnv = connection.apiKeyEnv.trim();
  if (baseUrl === preset.baseUrl && apiKeyEnv === preset.apiKeyEnv) return connection.kind;
  return { kind: connection.kind, ...(baseUrl ? { baseUrl } : {}), ...(apiKeyEnv !== preset.apiKeyEnv ? { apiKeyEnv } : {}) };
}
