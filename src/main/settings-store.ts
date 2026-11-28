import { app } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import { restoreSettings, settingsHaveWork } from "../shared/settings";
import type { FormState } from "../shared/types";

/** The saved settings panel; without a settings file, the newest session request that has work in it. */
export async function readSavedSettings(): Promise<FormState | null> {
  const file = settingsFile();
  try {
    return restoreSettings(JSON.parse(await fs.readFile(file, "utf8")));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") return null;
  }
  return readNewestSession();
}

/** Normalizes a form from the renderer and saves it as the settings file. */
export async function writeSavedSettings(request: unknown): Promise<void> {
  const restored = restoreSettings(request);
  if (!restored) return;
  const file = settingsFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${JSON.stringify(restored, null, 2)}\n`);
}

/** Restores the request of the newest session that names a skill, project or task. */
async function readNewestSession(): Promise<FormState | null> {
  const sessions = path.join(app.getPath("userData"), "sessions");
  let names: string[];
  try {
    names = (await fs.readdir(sessions)).sort();
  } catch {
    return null;
  }
  for (let index = names.length - 1; index >= 0; index -= 1) {
    const name = names[index];
    if (!name) continue;
    try {
      const raw = JSON.parse(await fs.readFile(path.join(sessions, name, "request.json"), "utf8"));
      const restored = restoreSettings(raw);
      if (restored && settingsHaveWork(restored)) return restored;
    } catch {
      continue;
    }
  }
  return null;
}

function settingsFile(): string {
  return path.join(app.getPath("userData"), "settings.json");
}
