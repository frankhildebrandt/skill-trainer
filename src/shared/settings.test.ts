import { describe, expect, it } from "vitest";
import { presetConnection } from "./connection";
import { DEFAULT_SETTINGS, DEFAULT_TAB, DEFAULT_TRAINING, formFromSettings, resolveForm, SETTINGS_VERSION, settingsFile, settingsHaveWork } from "./settings";

describe("default settings", () => {
  it("start on Cursor with both roles on the same connection and no overrides", () => {
    expect(DEFAULT_SETTINGS.version).toBe(SETTINGS_VERSION);
    expect(DEFAULT_SETTINGS.connections).toEqual([presetConnection("cursor")]);
    expect(DEFAULT_SETTINGS.tab.target).toEqual({ connectionId: "cursor", model: "composer-2.5" });
    expect(DEFAULT_SETTINGS.tab.optimizer).toEqual(DEFAULT_SETTINGS.tab.target);
    expect(DEFAULT_SETTINGS.tab.overrides).toEqual({});
    expect(DEFAULT_SETTINGS.defaults).toMatchObject({ steps: 2, runBudget: 48, attemptTimeoutMin: 12, verifyTimeoutSec: 180 });
  });
});

describe("resolveForm and formFromSettings", () => {
  it("lay a tab's overrides over the defaults", () => {
    const form = resolveForm({ ...DEFAULT_TAB, overrides: { steps: 5 } }, { ...DEFAULT_TRAINING, steps: 3, concurrency: 4 });
    expect(form.steps).toBe(5);
    expect(form.concurrency).toBe(4);
    expect(form.overrides).toEqual({ steps: 5 });
  });

  it("read the saved tab with the saved defaults", () => {
    const settings = { ...DEFAULT_SETTINGS, defaults: { ...DEFAULT_TRAINING, steps: 9 } };
    expect(formFromSettings(settings).steps).toBe(9);
  });
});

describe("settingsFile", () => {
  it("keeps defaults and assignment apart", () => {
    const connections = [presetConnection("cursor"), presetConnection("codex")];
    const tab = { ...resolveForm(DEFAULT_TAB, DEFAULT_TRAINING), task: "Build it.", overrides: { steps: 5 } };
    const settings = settingsFile(connections, DEFAULT_TRAINING, tab);
    expect(settings.connections).toBe(connections);
    expect(settings.defaults).toEqual(DEFAULT_TRAINING);
    expect(settings.tab.task).toBe("Build it.");
    expect(settings.tab.overrides).toEqual({ steps: 5 });
    expect(settings.tab).not.toHaveProperty("steps");
    expect(settings.defaults).not.toHaveProperty("task");
    expect(formFromSettings(settings).steps).toBe(5);
  });

  it("keeps fields of other shapes out of the settings", () => {
    const tab = { ...DEFAULT_TAB, apiKey: "secret" };
    expect(JSON.stringify(settingsFile(DEFAULT_SETTINGS.connections, { ...DEFAULT_TRAINING, apiKey: "secret" } as never, tab))).not.toContain("secret");
  });
});

describe("settingsHaveWork", () => {
  it("is true when the assignment names a skill, a project or a task", () => {
    expect(settingsHaveWork(DEFAULT_SETTINGS.tab)).toBe(false);
    expect(settingsHaveWork({ ...DEFAULT_SETTINGS.tab, task: "Build it." })).toBe(true);
    expect(settingsHaveWork({ ...DEFAULT_SETTINGS.tab, skillPath: " " })).toBe(false);
  });
});
