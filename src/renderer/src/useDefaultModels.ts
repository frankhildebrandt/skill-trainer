import { useEffect, type Dispatch, type SetStateAction } from "react";
import { restoreProvider, type ProviderKind } from "@shared/provider";
import type { FormState, ModelOption } from "@shared/types";

/**
 * Fills empty target and optimizer models with the provider's first catalog model once the
 * catalog arrives. Nothing changes while the tab is busy or after the provider was switched.
 */
export function useDefaultModels(
  models: ModelOption[],
  kind: ProviderKind,
  busy: boolean,
  setForm: Dispatch<SetStateAction<FormState>>,
): void {
  useEffect(() => {
    const model = models[0]?.id;
    if (!model || busy) return;
    setForm((prev) => {
      if (restoreProvider(prev.provider).kind !== kind || (prev.targetModel && prev.optimizerModel)) return prev;
      return { ...prev, targetModel: prev.targetModel || model, optimizerModel: prev.optimizerModel || model };
    });
  }, [models, kind, busy, setForm]);
}
