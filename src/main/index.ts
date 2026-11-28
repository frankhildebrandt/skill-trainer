import { app, BrowserWindow } from "electron";
import { installAppMenu } from "./app-menu";
import { createAppWindow, loadIcon } from "./app-window";
import { attachWindow, registerBackend } from "./ipc";
import { localeReady } from "./locale";
import { loadLoginEnv } from "./login-env";

function createWindow(): BrowserWindow {
  const win = createAppWindow({ width: 1280, height: 880, minWidth: 980, minHeight: 700, title: "Skill Trainer" });
  attachWindow(win);
  return win;
}

app.whenReady().then(async () => {
  await loadLoginEnv();
  const icon = loadIcon();
  if (icon) app.dock?.setIcon(icon);
  registerBackend();
  void localeReady().then(installAppMenu);
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
