import { app } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import { settingsHaveWork, type SettingsFile } from "../shared/settings";
import { restoreSettings } from "../shared/settings-restore";
import { settingsFromRequest } from "../shared/train-request";
import type { TrainRequest } from "../shared/types";
import { restoreSessionRequest } from "../trainer/session-record";

/** The saved settings, migrated to the current layout; without a settings file, the newest session that has work in it. */
export async function readSavedSettings(): Promise<SettingsFile | null> {
  try {
    return restoreSettings(JSON.parse(await fs.readFile(settingsFile(), "utf8")));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") return null;
  }
  return readNewestSession();
}

/** Normalizes settings from the renderer and saves them as the settings file. */
export async function writeSavedSettings(raw: unknown): Promise<void> {
  const restored = restoreSettings(raw);
  if (!restored) return;
  const file = settingsFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${JSON.stringify(restored, null, 2)}\n`);
}

/** Saves a starting session's form, keeping the connections that other tabs use. */
export async function saveRequestSettings(request: TrainRequest): Promise<void> {
  await writeSavedSettings(settingsFromRequest(await readSavedSettings(), request));
}

/** Restores the request of the newest session that names a skill, project or task. */
async function readNewestSession(): Promise<SettingsFile | null> {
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
      const restored = restoreSessionRequest(raw);
      if (restored && settingsHaveWork(restored.tab)) return restored;
    } catch {
      continue;
    }
  }
  return null;
}

function settingsFile(): string {
  return path.join(app.getPath("userData"), "settings.json");
}
