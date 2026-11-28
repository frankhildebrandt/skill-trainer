import type { BrowserWindow } from "electron";
import { t } from "./locale";

let windowRef: BrowserWindow | null = null;

/** Remembers the main window until it closes; events and dialogs go to it. */
export function attachWindow(win: BrowserWindow): void {
  windowRef = win;
  win.on("closed", () => {
    if (windowRef === win) windowRef = null;
  });
}

/** The open main window, if any. */
export function mainWindow(): BrowserWindow | null {
  return windowRef && !windowRef.isDestroyed() ? windowRef : null;
}

/** The parent for native dialogs; refuses when no main window is open. */
export function dialogParent(): BrowserWindow {
  const win = mainWindow();
  if (win) return win;
  throw new Error(t("backend.noWindow"));
}

/** Sends one message to each distinct open window. */
export function sendToWindows(windows: Array<BrowserWindow | null>, channel: string, payload: unknown): void {
  for (const win of new Set(windows)) {
    if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
  }
}
