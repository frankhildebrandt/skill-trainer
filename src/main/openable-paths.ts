import path from "node:path";
import type { TrainerEvent } from "../shared/types";

const openable = new Set<string>();

/**
 * Records the folders a trainer event hands to the renderer (session folder, kept workspaces),
 * so `shell:open` can open them and nothing else.
 */
export function noteOpenable(event: TrainerEvent): void {
  if (event.type === "done") openable.add(path.resolve(event.summary.sessionDir));
  if (event.type === "run_finished" && event.run.keptWorkspace) openable.add(path.resolve(event.run.keptWorkspace));
}

/** True only for a path the backend reported itself; anything inside it does not count. */
export function isOpenable(target: unknown): target is string {
  return typeof target === "string" && openable.has(path.resolve(target));
}
