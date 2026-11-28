import type { TrainRequest } from "../shared/types";
import { sameBundle } from "../trainer/skill-bundle";
import { saveSkillOutput } from "../trainer/skill-output";
import { t } from "./locale";
import { runSession, type SessionOutcome } from "./session-runner";
import { saveRequestSettings } from "./settings-store";
import { stamp } from "./stamp";

interface SessionRecord extends SessionOutcome {
  running: boolean;
  writing: boolean;
  controller: AbortController;
}

const sessions = new Map<string, SessionRecord>();

/** Forgets every training tab, as on a fresh start. */
export function resetSessions(): void {
  sessions.clear();
}

/** Saves the form and runs a session for one training tab; refuses while that tab is busy. */
export async function startSession(request: TrainRequest, id: string): Promise<{ sessionDir: string; sessionId: string }> {
  const current = sessions.get(id);
  if (current?.running || current?.writing) throw new Error(t("backend.alreadyRunning"));
  const controller = new AbortController();
  const record: SessionRecord = { running: true, controller, summary: null, skillRoot: null, writing: false };
  sessions.set(id, record);
  try {
    await saveRequestSettings(request);
    const summary = await runSession(request, controller, id, record);
    return { sessionDir: summary.sessionDir, sessionId: id };
  } finally {
    record.running = false;
  }
}

/** Cancels the tab's running session, if any. */
export function cancelSession(id: string): void {
  sessions.get(id)?.controller.abort();
}

/** Writes the tab's best skill back to its folder, with a backup, once the session has finished. */
export async function writeBackSession(id: string): Promise<{ backupPath: string | null; skillPath: string }> {
  const record = sessions.get(id);
  if (!record) throw new Error(t("backend.noFinishedRun"));
  if (record.running || record.writing) throw new Error(t("backend.busy"));
  record.writing = true;
  try {
    return await writeBack(record);
  } finally {
    record.writing = false;
  }
}

/** Saves the best skill unless it equals the original; new skills are created, existing ones backed up. */
async function writeBack(record: SessionOutcome): Promise<{ backupPath: string | null; skillPath: string }> {
  if (!record.summary || !record.skillRoot) throw new Error(t("backend.noFinishedRun"));
  const summary = record.summary;
  if (sameBundle(summary.originalSkill, summary.bestSkill, summary.originalFiles, summary.bestFiles)) {
    throw new Error(t("backend.noChanges"));
  }
  return saveSkillOutput({ destination: record.skillRoot, files: summary.bestFiles,
    originalFiles: summary.originalFiles, create: summary.workflow === "create", stamp: stamp() });
}
