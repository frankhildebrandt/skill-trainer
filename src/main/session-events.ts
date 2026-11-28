import fs from "node:fs/promises";
import path from "node:path";
import type { LoopEvent, SessionEvent, TrainerEvent } from "../shared/types";
import { mainWindow } from "./main-window";
import { noteOpenable } from "./openable-paths";

export type Emit = (event: TrainerEvent) => void;

/**
 * Emits events of one session: tags them with the training tab, records openable folders,
 * appends them to `events.jsonl` and forwards them to the main window.
 */
export function sessionEmitter(sessionDir: string, sessionId: string): Emit {
  const log = path.join(sessionDir, "events.jsonl");
  return (event) => {
    const tagged: SessionEvent = { ...event, sessionId };
    noteOpenable(event);
    void fs.appendFile(log, `${JSON.stringify(tagged)}\n`).catch(() => undefined);
    mainWindow()?.webContents.send("trainer:event", tagged);
  };
}

/** Forwards loop events except its own `done`; the session emits the complete summary itself. */
export function withoutLoopDone(emit: Emit): (event: LoopEvent) => void {
  return (event) => {
    if (event.type !== "done") emit(event);
  };
}
