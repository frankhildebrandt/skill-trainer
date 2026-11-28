import type { MenuItemConstructorOptions } from "electron";
import type { TranslationKey } from "../shared/i18n";

/** What the application menu needs to know; no Electron objects, so it stays testable. */
export interface MenuInput {
  platform: NodeJS.Platform;
  appName: string;
  t: (key: TranslationKey) => string;
  openSettings: () => void;
}

/**
 * The application menu: Electron's standard menus plus "Settings…" (⌘, or Ctrl+,). On macOS the
 * item sits in the app menu and the standard file menu keeps ⌘W; elsewhere it sits in a file
 * menu next to quitting.
 */
export function menuTemplate({ platform, appName, t, openSettings }: MenuInput): MenuItemConstructorOptions[] {
  const settings: MenuItemConstructorOptions = { label: t("menu.settings"), accelerator: "CmdOrCtrl+,", click: () => openSettings() };
  const standard: MenuItemConstructorOptions[] = [{ role: "editMenu" }, { role: "viewMenu" }, { role: "windowMenu" }];
  if (platform === "darwin") {
    return [{ label: appName, submenu: macAppMenu(settings) }, { role: "fileMenu" }, ...standard];
  }
  return [{ label: t("menu.file"), submenu: [settings, { type: "separator" }, { role: "quit" }] }, ...standard];
}

/** The macOS app menu in its usual order, with the settings after "About". */
function macAppMenu(settings: MenuItemConstructorOptions): MenuItemConstructorOptions[] {
  return [
    { role: "about" },
    { type: "separator" },
    settings,
    { type: "separator" },
    { role: "services" },
    { type: "separator" },
    { role: "hide" },
    { role: "hideOthers" },
    { role: "unhide" },
    { type: "separator" },
    { role: "quit" },
  ];
}
