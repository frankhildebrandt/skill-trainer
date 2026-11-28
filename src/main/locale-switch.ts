import { installAppMenu } from "./app-menu";
import { mainWindow, sendToWindows } from "./main-window";
import { persistLocale, selectLocale } from "./locale";
import { pickerWindow, retitlePicker } from "./run-picker-window";

/**
 * Applies a language chosen in any window: rebuilds the menu, retitles the picker, tells
 * every window, then saves it.
 */
export async function switchLocale(value: unknown): Promise<void> {
  const locale = selectLocale(value);
  installAppMenu();
  retitlePicker();
  sendToWindows([mainWindow(), pickerWindow()], "locale:changed", locale);
  await persistLocale(locale);
}
