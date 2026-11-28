import { app, BrowserWindow, nativeImage, type NativeImage } from "electron";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rendererEntry } from "./app-origin";
import { guardContents } from "./window-guard";

export interface AppWindowOptions {
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  title: string;
  /** Query parameters for the renderer, e.g. `{ picker: "runs" }`. */
  query?: Record<string, string>;
}

/** Creates a sandboxed, navigation-guarded window that shows the app renderer. */
export function createAppWindow({ query = {}, ...size }: AppWindowOptions): BrowserWindow {
  const win = new BrowserWindow({
    ...size,
    backgroundColor: "#030509",
    icon: loadIcon(),
    ...(process.platform === "darwin"
      ? { titleBarStyle: "hidden" as const, trafficLightPosition: { x: 18, y: 19 } }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });
  guardContents(win.webContents);
  loadRenderer(win, query);
  return win;
}

export function loadIcon(): NativeImage | undefined {
  const file = path.join(app.getAppPath(), "resources", "icon.png");
  if (!fs.existsSync(file)) return undefined;
  const image = nativeImage.createFromPath(file);
  return image.isEmpty() ? undefined : image;
}

function loadRenderer(win: BrowserWindow, query: Record<string, string>): void {
  const entry = rendererEntry();
  if (entry.protocol === "file:") {
    void win.loadFile(fileURLToPath(entry), { query });
    return;
  }
  for (const [name, value] of Object.entries(query)) entry.searchParams.set(name, value);
  void win.loadURL(entry.href);
}
