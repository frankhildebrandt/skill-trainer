import { extraLines } from "../extra-lines";
import type { FormState } from "../form-state";
import { describeProvider, restoreProvider } from "../provider";
import type { ScenarioFields } from "./scenario-fields";
import type { ManifestProvider, ManifestSettings, ManifestSource } from "./schema";

/** Task, extra tasks and verification as the settings panel currently holds them. */
export function fieldsOfForm(form: FormState): ScenarioFields {
  return {
    task: form.task.trim(),
    extraTasks: extraLines(form.extraTasks),
    verifyMode: form.verifyMode,
    verifyCommand: form.verifyMode === "command" ? form.verifyCommand.trim() : "",
    gateOnEmptyRepo: form.gateOnEmptyRepo,
  };
}

/** Project defaults for a new manifest: target, optimizer and loop sizes of the settings panel. */
export function defaultsOfForm(form: FormState): ManifestSettings {
  const target = form.targetModel.trim();
  const optimizer = form.optimizerModel.trim();
  return {
    target: { provider: manifestProvider(form), ...(target ? { model: target } : {}) },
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

/** The provider as a bare kind, or with endpoint details where they differ from the provider's presets. */
function manifestProvider(form: FormState): ManifestProvider {
  const provider = restoreProvider(form.provider);
  const preset = describeProvider(provider.kind);
  const baseUrl = provider.baseUrl?.trim() ?? "";
  const apiKeyEnv = provider.apiKeyEnv?.trim() ?? "";
  if (baseUrl === preset.baseUrl && apiKeyEnv === preset.apiKeyEnv) return provider.kind;
  return { kind: provider.kind, ...(baseUrl ? { baseUrl } : {}), ...(apiKeyEnv !== preset.apiKeyEnv ? { apiKeyEnv } : {}) };
}
