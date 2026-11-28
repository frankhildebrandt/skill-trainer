import { BrowserWindow, type WebContents } from "electron";
import type { CursorRunCatalog } from "../shared/cursor-runs";
import { listRepoRuns } from "../trainer/repo-runs";
import { createAppWindow } from "./app-window";
import { currentLocale, t } from "./locale";

let pickerWin: BrowserWindow | null = null;
let pickerWorkspace = "";
let settlePick: ((prompt: string | null) => void) | null = null;
let pendingPick: Promise<string | null> | null = null;

/**
 * Opens the Cursor run picker for a project and resolves with the chosen prompt, or null when
 * the window closes without a choice. A second request focuses the open picker instead.
 */
export function pickRun(workspace: string): Promise<string | null> {
  if (pickerWin && !pickerWin.isDestroyed() && pendingPick) {
    pickerWin.focus();
    return pendingPick;
  }
  pickerWorkspace = workspace;
  const win = openPicker();
  pendingPick = new Promise((resolve) => {
    settlePick = (prompt) => {
      settlePick = null;
      pendingPick = null;
      resolve(prompt);
    };
  });
  win.on("closed", () => {
    if (pickerWin === win) pickerWin = null;
    settlePick?.(null);
  });
  return pendingPick;
}

/** Local, cloud or all runs of the project the picker was opened for. */
export function pickerCatalog(scope: unknown): Promise<CursorRunCatalog> {
  if (!pickerWorkspace) throw new Error(t("backend.noProject"));
  const which = scope === "local" || scope === "cloud" ? scope : "all";
  return listRepoRuns(pickerWorkspace, undefined, which, currentLocale());
}

/** Resolves the pending pick with the chosen prompt (ignoring empty ones) and closes the picker. */
export function chooseRun(sender: WebContents, prompt: unknown): void {
  const text = typeof prompt === "string" ? prompt.trim() : "";
  if (!text) return;
  closeWith(sender, text);
}

/** Resolves the pending pick without a prompt and closes the picker. */
export function cancelRunPick(sender: WebContents): void {
  closeWith(sender, null);
}

/** The open picker window, if any. */
export function pickerWindow(): BrowserWindow | null {
  return pickerWin && !pickerWin.isDestroyed() ? pickerWin : null;
}

/** Shows the picker title in the current language. */
export function retitlePicker(): void {
  pickerWindow()?.setTitle(t("backend.cursorRuns"));
}

/** Creates the picker window and remembers it. */
function openPicker(): BrowserWindow {
  const win = createAppWindow({ width: 960, height: 780, minWidth: 680, minHeight: 520, title: t("backend.cursorRuns"), query: { picker: "runs" } });
  pickerWin = win;
  return win;
}

/** Settles the pending pick and closes the window that sent the answer. */
function closeWith(sender: WebContents, prompt: string | null): void {
  const win = BrowserWindow.fromWebContents(sender);
  settlePick?.(prompt);
  if (win && !win.isDestroyed()) win.close();
}
