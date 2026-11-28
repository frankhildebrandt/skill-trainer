import { useEffect } from "react";
import type { FormState, TrainerApi } from "@shared/types";

const SAVE_DELAY_MS = 250;

/** Saves the form of the visible tab shortly after it stops changing. */
export function useSettingsAutosave(api: TrainerApi | undefined, form: FormState, active: boolean): void {
  useEffect(() => {
    if (!api || !active) return;
    const timer = setTimeout(() => {
      void api.saveSettings(form);
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [api, form, active]);
}
