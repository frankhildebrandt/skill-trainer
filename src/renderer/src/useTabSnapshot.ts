import { useEffect, useRef } from "react";
import type { TabSnapshot } from "./tab-snapshot";

/**
 * Reports a tab's snapshot whenever a shown field changes. The callback is read through a ref,
 * so a new callback identity alone does not report again.
 */
export function useTabSnapshot(snapshot: TabSnapshot, onSnapshot: (snapshot: TabSnapshot) => void): void {
  const callback = useRef(onSnapshot);
  callback.current = onSnapshot;
  const { id, label, status, tone, running, form } = snapshot;
  useEffect(() => {
    callback.current({ id, label, status, tone, running, form });
  }, [id, label, status, tone, running, form]);
}
