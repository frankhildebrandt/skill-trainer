import type { ProviderConfig } from "../shared/provider";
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

/** Lets the chosen model suggest goal and task for a skill, in the app language. */
export async function deriveFields(skillPath: unknown, modelId: unknown, config: ProviderConfig): Promise<SkillFields> {
  const model = String(modelId ?? "").trim();
  if (!model) throw new Error(t("runner.noModel"));
  const bundle = await loadSkillBundle(String(skillPath ?? ""));
  const controller = new AbortController();
  return providerFor(config).deriveFields({
    locale: currentLocale(),
    translate: t,
    model,
    skill: bundle.document,
    files: bundle.files,
    signal: controller.signal,
  });
}
