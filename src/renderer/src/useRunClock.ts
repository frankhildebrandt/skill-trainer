import { useEffect, useState } from "react";
import { isLive, type LiveRun } from "./live-run";

/** The current time, ticking every second while any agent of the session is live. */
export function useRunClock(runs: LiveRun[]): number {
  const [now, setNow] = useState(() => Date.now());
  const anyLive = runs.some((run) => isLive(run));
  useEffect(() => {
    if (!anyLive) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [anyLive]);
  return now;
}
