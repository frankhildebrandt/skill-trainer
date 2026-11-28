import { useEffect, type Dispatch, type SetStateAction } from "react";
import type { FormState, ModelOption } from "@shared/types";

/**
 * Fills empty target and optimizer models with the first catalog model of the tab's
 * connection once the catalog arrives. Nothing changes while the tab is busy or after the
 * tab switched to another connection.
 */
export function useDefaultModels(
  models: ModelOption[],
  connectionId: string,
  busy: boolean,
  setForm: Dispatch<SetStateAction<FormState>>,
): void {
  useEffect(() => {
    const model = models[0]?.id;
    if (!model || busy) return;
    setForm((prev) => {
      const { target, optimizer } = prev;
      if (target.connectionId !== connectionId || (target.model && optimizer.model)) return prev;
      return { ...prev, target: { ...target, model: target.model || model }, optimizer: { ...optimizer, model: optimizer.model || model } };
    });
  }, [models, connectionId, busy, setForm]);
}
