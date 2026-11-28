import { describe, expect, it, vi } from "vitest";
import type { MenuItemConstructorOptions } from "electron";
import { menuTemplate } from "./menu-template";

const t = (key: string) => `«${key}»`;

/** Every item of the template, submenus included. */
function items(template: MenuItemConstructorOptions[]): MenuItemConstructorOptions[] {
  return template.flatMap((item) => [item, ...(Array.isArray(item.submenu) ? items(item.submenu) : [])]);
}

describe("menuTemplate", () => {
  it("puts the settings into the app menu on macOS with ⌘,", () => {
    const openSettings = vi.fn();
    const [appMenu] = menuTemplate({ platform: "darwin", appName: "Skill Trainer", t, openSettings });
    expect(appMenu?.label).toBe("Skill Trainer");
    const settings = (appMenu?.submenu as MenuItemConstructorOptions[]).find((item) => item.label === "«menu.settings»");
    expect(settings?.accelerator).toBe("CmdOrCtrl+,");
    settings?.click?.(undefined as never, undefined, undefined as never);
    expect(openSettings).toHaveBeenCalledOnce();
  });

  it("puts the settings into a file menu elsewhere with Ctrl+,", () => {
    const [fileMenu] = menuTemplate({ platform: "linux", appName: "Skill Trainer", t, openSettings: vi.fn() });
    expect(fileMenu?.label).toBe("«menu.file»");
    expect((fileMenu?.submenu as MenuItemConstructorOptions[])[0]).toMatchObject({ label: "«menu.settings»", accelerator: "CmdOrCtrl+," });
  });

  it("keeps the standard edit, view and window menus so copy, paste and reload still work", () => {
    const roles = items(menuTemplate({ platform: "darwin", appName: "Skill Trainer", t, openSettings: vi.fn() })).map((item) => item.role);
    expect(roles).toEqual(expect.arrayContaining(["fileMenu", "editMenu", "viewMenu", "windowMenu", "quit"]));
  });
});
