import { useEffect } from "react";
import type { SettingsFile, TrainerApi } from "@shared/types";

const SAVE_DELAY_MS = 250;

/** Saves the settings shortly after they stop changing; null saves nothing. */
export function useSettingsAutosave(api: TrainerApi | undefined, settings: SettingsFile | null): void {
  useEffect(() => {
    if (!api || !settings) return;
    const timer = setTimeout(() => {
      void api.saveSettings(settings);
    }, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [api, settings]);
}
