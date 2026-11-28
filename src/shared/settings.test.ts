import { describe, expect, it } from "vitest";
import { presetConnection } from "./connection";
import { DEFAULT_SETTINGS, formFromSettings, SETTINGS_VERSION, settingsFromForm, settingsHaveWork } from "./settings";

describe("default settings", () => {
  it("start on Cursor with both roles on the same connection", () => {
    expect(DEFAULT_SETTINGS.version).toBe(SETTINGS_VERSION);
    expect(DEFAULT_SETTINGS.connections).toEqual([presetConnection("cursor")]);
    expect(DEFAULT_SETTINGS.tab.target).toEqual({ connectionId: "cursor", model: "composer-2.5" });
    expect(DEFAULT_SETTINGS.tab.optimizer).toEqual(DEFAULT_SETTINGS.tab.target);
    expect(DEFAULT_SETTINGS.defaults).toMatchObject({ steps: 2, runBudget: 48, attemptTimeoutMin: 12, verifyTimeoutSec: 180 });
  });
});

describe("formFromSettings and settingsFromForm", () => {
  it("seed a tab with the defaults and split it back into defaults and assignment", () => {
    const form = { ...formFromSettings(DEFAULT_SETTINGS), task: "Build it.", steps: 5 };
    const connections = [presetConnection("cursor"), presetConnection("codex")];
    const settings = settingsFromForm(connections, form);
    expect(settings.connections).toBe(connections);
    expect(settings.defaults.steps).toBe(5);
    expect(settings.tab.task).toBe("Build it.");
    expect(settings.tab).not.toHaveProperty("steps");
    expect(settings.defaults).not.toHaveProperty("task");
    expect(formFromSettings(settings)).toEqual(form);
  });

  it("keep fields of other shapes out of the settings", () => {
    const form = { ...formFromSettings(DEFAULT_SETTINGS), apiKey: "secret" };
    expect(JSON.stringify(settingsFromForm(DEFAULT_SETTINGS.connections, form))).not.toContain("secret");
  });
});

describe("settingsHaveWork", () => {
  it("is true when the assignment names a skill, a project or a task", () => {
    expect(settingsHaveWork(DEFAULT_SETTINGS.tab)).toBe(false);
    expect(settingsHaveWork({ ...DEFAULT_SETTINGS.tab, task: "Build it." })).toBe(true);
    expect(settingsHaveWork({ ...DEFAULT_SETTINGS.tab, skillPath: " " })).toBe(false);
  });
});
