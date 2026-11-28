import { useState } from "react";

/** The agent tabs of the agent pane and which one is shown. */
export function useAgentTabs() {
  const [tabs, setTabs] = useState<string[]>([]);
  const [openRun, setOpenRun] = useState<string | null>(null);

  /** Shows an agent, adding a tab for it if needed. */
  function open(runId: string) {
    setTabs((prev) => (prev.includes(runId) ? prev : [...prev, runId]));
    setOpenRun(runId);
  }

  /** Closes an agent's tab; closing the shown tab shows its left neighbor. */
  function close(runId: string) {
    const next = tabs.filter((tab) => tab !== runId);
    setTabs(next);
    if (openRun === runId) {
      const index = Math.max(0, tabs.indexOf(runId) - 1);
      setOpenRun(next[index] ?? null);
    }
  }

  /** Closes every tab, as for a new session. */
  function reset() {
    setTabs([]);
    setOpenRun(null);
  }

  return { tabs, openRun, open, close, select: setOpenRun, reset };
}
