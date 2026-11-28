import type { RunBlock } from "@shared/run-log";
import type { LocalizedLabel, Trajectory } from "@shared/types";

/** One agent of a session as the history and the agent pane show it. */
export interface LiveRun {
  runId: string;
  phase: Trajectory["phase"];
  ground: Trajectory["ground"];
  taskPrompt: string;
  title?: string;
  label?: LocalizedLabel;
  blocks: RunBlock[];
  startedAt?: number;
  endedAt?: number;
  settled?: boolean;
  trajectory?: Trajectory;
}

/** True while the agent has neither a trajectory nor a closing event. */
export function isLive(run: LiveRun): boolean {
  return !run.trajectory && !run.settled;
}
