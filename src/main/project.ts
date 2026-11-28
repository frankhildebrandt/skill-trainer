import fs from "node:fs/promises";
import path from "node:path";
import { LocalizedError } from "../shared/localized-error";
import { defaultsOfForm, fieldsOfForm, sourcesOfSkills } from "../shared/manifest/from-form";
import type { ProjectOverview } from "../shared/manifest/overview";
import { isRepoPath, toRepoPath } from "../shared/manifest/paths";
import { scenarioOfFields } from "../shared/manifest/scenario-fields";
import { SCENARIO_ID } from "../shared/manifest/scenario-id";
import { scenarioSchema } from "../shared/manifest/schema";
import { DEFAULT_SETTINGS, restoreSettings } from "../shared/settings";
import { discoverSkills, skillKey } from "../trainer/manifest/discover";
import { manifestPath } from "../trainer/manifest/load";
import { projectOverview } from "../trainer/manifest/overview";
import { initManifest, saveScenario } from "../trainer/manifest/write";
import { projectRoot } from "../trainer/project-skills";
import { resolveSkillRoot } from "../trainer/skill-bundle";
import { t } from "./locale";
import { projectFolder } from "./project-folder";

/** The project view of a folder: its skills, scenarios and training status. */
export async function loadProject(workspacePath: unknown): Promise<ProjectOverview> {
  return projectOverview(await projectFolder(workspacePath), t);
}

/**
 * Creates the project's manifest from what is there: the folders its skills lie in become
 * sources, and target, optimizer and loop sizes of the given form become the defaults.
 */
export async function createProjectManifest(workspacePath: unknown, form: unknown): Promise<ProjectOverview> {
  const root = await projectRoot(await projectFolder(workspacePath));
  const skills = await discoverSkills(root, null);
  await initManifest(root, {
    sources: sourcesOfSkills(skills.map(skillKey)),
    defaults: defaultsOfForm(restoreSettings(form) ?? DEFAULT_SETTINGS),
  });
  return projectOverview(root, t);
}

/**
 * Saves task, extra tasks and verification of a form as a scenario of its skill, under the
 * form's scenario ID. Returns the manifest's path.
 */
export async function saveFormScenario(form: unknown): Promise<{ manifestPath: string; scenarioId: string }> {
  const settings = restoreSettings(form) ?? DEFAULT_SETTINGS;
  const root = await projectRoot(await projectFolder(settings.workspacePath));
  const skillRoot = await fs.realpath(await resolveSkillRoot(settings.skillPath));
  const key = toRepoPath(path.relative(root, skillRoot));
  if (!isRepoPath(key)) throw new LocalizedError("project.skillOutside");
  if (!SCENARIO_ID.test(settings.scenarioId)) throw new LocalizedError("project.scenarioIdInvalid");
  const scenario = scenarioSchema.safeParse(scenarioOfFields(settings.scenarioId, fieldsOfForm(settings)));
  if (!scenario.success) throw new LocalizedError("project.scenarioIncomplete");
  await saveScenario(root, key, scenario.data);
  return { manifestPath: manifestPath(root), scenarioId: scenario.data.id };
}
