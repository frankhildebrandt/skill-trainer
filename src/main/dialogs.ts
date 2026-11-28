import { dialog } from "electron";
import { t } from "./locale";
import { dialogParent } from "./main-window";

/** Asks for a skill folder or SKILL.md; null when cancelled. */
export async function chooseSkill(): Promise<string | null> {
  const result = await dialog.showOpenDialog(dialogParent(), {
    title: t("backend.chooseSkill"),
    properties: ["openFile", "openDirectory"],
  });
  return result.canceled ? null : (result.filePaths[0] ?? null);
}

/** Asks for a project folder; null when cancelled. */
export async function chooseFolder(): Promise<string | null> {
  const result = await dialog.showOpenDialog(dialogParent(), {
    title: t("backend.chooseProject"),
    properties: ["openDirectory"],
  });
  return result.canceled ? null : (result.filePaths[0] ?? null);
}

/** Asks where a new skill folder should go; null when cancelled. */
export async function chooseSkillDestination(): Promise<string | null> {
  const result = await dialog.showSaveDialog(dialogParent(), {
    title: t("backend.skillDestination"),
    buttonLabel: t("backend.chooseDestination"),
    defaultPath: "new-skill",
    properties: ["createDirectory"],
  });
  return result.canceled ? null : (result.filePath ?? null);
}
