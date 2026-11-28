import { app, Menu } from "electron";
import { t } from "./locale";
import { mainWindow } from "./main-window";
import { menuTemplate } from "./menu-template";

/** Sets the application menu in the current language; called again after a language switch. */
export function installAppMenu(): void {
  const template = menuTemplate({ platform: process.platform, appName: app.name, t, openSettings });
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/** Asks the main window to show its settings page, bringing the window to the front. */
function openSettings(): void {
  const win = mainWindow();
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  win.webContents.send("settings:open");
}
