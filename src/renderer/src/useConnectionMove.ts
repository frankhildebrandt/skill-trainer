import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import type { TabAssignment } from "@shared/types";
import { moveRoles, type ConnectionMove } from "./role-form";

/**
 * Applies each move of roles that happens while the tab is open. A move that was already
 * published when the tab opened is skipped, because the tab's first form came after it.
 */
export function useConnectionMove(move: ConnectionMove | null, setForm: Dispatch<SetStateAction<TabAssignment>>): void {
  const applied = useRef(move);
  useEffect(() => {
    if (!move || move === applied.current) return;
    applied.current = move;
    setForm((prev) => moveRoles(prev, move));
  }, [move, setForm]);
}
