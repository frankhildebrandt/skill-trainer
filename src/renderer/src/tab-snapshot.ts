import type { TabAssignment } from "@shared/types";
import type { TabTone } from "./training-status";

/** What the global tab bar shows of one training tab, reported by the tab itself. */
export interface TabSnapshot {
  id: string;
  label: string;
  status: string;
  tone: TabTone;
  running: boolean;
  form: TabAssignment;
}

/** True when two snapshots would render the same tab. */
export function sameSnapshot(left: TabSnapshot | undefined, right: TabSnapshot): boolean {
  if (!left) return false;
  return left.label === right.label
    && left.status === right.status
    && left.tone === right.tone
    && left.running === right.running
    && left.form === right.form;
}
