import type { ProviderConfig } from "../shared/provider";
import { addUsage, type TokenUsage } from "../shared/usage";
import { loadSkillBundle } from "../trainer/skill-bundle";
import type { SkillFields } from "../trainer/skill-fields";
import { providerFor } from "../trainer/providers";
import { currentLocale, t } from "./locale";

/** The settings panel's summary of a skill folder. */
export interface SkillPreview {
  name: string;
  chars: number;
  preview: string;
  root: string;
  fileCount: number;
  files: string[];
}

/** Loads a skill folder and summarizes it for the settings panel. */
export async function readSkillPreview(skillPath: string): Promise<SkillPreview> {
  const bundle = await loadSkillBundle(skillPath);
  return {
    name: bundle.name,
    chars: bundle.document.length,
    preview: bundle.document.slice(0, 1200),
    root: bundle.root,
    fileCount: bundle.files.length,
    files: bundle.files.map((file) => file.path),
  };
}

/** Goal and task for the form, with the tokens the analysis used when the provider reported them. */
export type DerivedFields = SkillFields & { usage?: TokenUsage };

/** Lets the chosen model suggest goal and task for a skill on the connection of its role, in the app language. */
export async function deriveFields(skillPath: unknown, modelId: unknown, config: ProviderConfig): Promise<DerivedFields> {
  const model = String(modelId ?? "").trim();
  if (!model) throw new Error(t("runner.noModel"));
  const bundle = await loadSkillBundle(String(skillPath ?? ""));
  const controller = new AbortController();
  let usage: TokenUsage | undefined;
  const fields = await providerFor(config).deriveFields({
    locale: currentLocale(),
    translate: t,
    model,
    skill: bundle.document,
    files: bundle.files,
    signal: controller.signal,
    onUsage: (next) => { usage = addUsage(usage, next); },
  });
  return usage ? { ...fields, usage } : fields;
}
