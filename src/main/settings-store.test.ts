import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { presetConnection } from "../shared/connection";
import { DEFAULT_SETTINGS, formFromSettings } from "../shared/settings";
import { resolveRequest } from "../shared/train-request";

const mocks = vi.hoisted(() => ({ userData: "" }));
vi.mock("electron", () => ({ app: { getPath: () => mocks.userData } }));
import { readSavedSettings, saveRequestSettings, writeSavedSettings } from "./settings-store";

beforeEach(async () => {
  mocks.userData = await fs.mkdtemp(path.join(os.tmpdir(), "settings-store-"));
});

afterEach(async () => {
  await fs.rm(mocks.userData, { recursive: true, force: true });
});

async function writeJson(relative: string, value: unknown): Promise<void> {
  const file = path.join(mocks.userData, relative);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(value));
}

async function readSettingsText(): Promise<string> {
  return fs.readFile(path.join(mocks.userData, "settings.json"), "utf8");
}

describe("settings file", () => {
  it("loads a flat settings file of an older version in the current layout", async () => {
    await writeJson("settings.json", { provider: "codex", task: "Build it.", targetModel: "codex-model", attemptTimeoutMin: 5 });
    expect(await readSavedSettings()).toMatchObject({
      version: 2, connections: [presetConnection("codex")], defaults: { attemptTimeoutMin: 5 },
      tab: { task: "Build it.", target: { connectionId: "codex", model: "codex-model" } },
    });
  });

  it("saves the current layout and never a key value", async () => {
    const leaky = { ...DEFAULT_SETTINGS, connections: [{ ...presetConnection("openai"), apiKey: "secret" }] };
    await writeSavedSettings(leaky);
    const text = await readSettingsText();
    expect(JSON.parse(text)).toMatchObject({ version: 2, connections: [{ kind: "openai", apiKeyEnv: "OPENAI_API_KEY" }] });
    expect(text).not.toContain("secret");
  });

  it("keeps the connections of other tabs when a session starts", async () => {
    const codex = presetConnection("codex");
    await writeSavedSettings({ ...DEFAULT_SETTINGS, connections: [presetConnection("cursor"), codex] });
    const form = { ...formFromSettings(DEFAULT_SETTINGS), task: "Build it." };
    await saveRequestSettings(resolveRequest(form, [presetConnection("cursor")]));
    expect(JSON.parse(await readSettingsText())).toMatchObject({ connections: [{ id: "cursor" }, { id: "codex" }], tab: { task: "Build it." } });
  });
});

describe("session fallback", () => {
  it("restores the newest session with work when there is no settings file", async () => {
    await writeJson("sessions/2026-01-01/request.json", { skillPath: "/tmp/old", auftrag: "Alt", attemptTimeoutMs: 600_000 });
    await writeJson("sessions/2026-02-01/request.json", { version: 2, skillPath: "/tmp/new", task: "Neu",
      target: { connection: presetConnection("ollama"), model: "small" }, optimizer: { connection: presetConnection("ollama"), model: "large" } });
    await writeJson("sessions/2026-03-01/request.json", { version: 2, skillPath: "", task: "" });
    expect(await readSavedSettings()).toMatchObject({ connections: [presetConnection("ollama")], tab: { skillPath: "/tmp/new", target: { model: "small" } } });
  });

  it("opens sessions written before request versions existed", async () => {
    await writeJson("sessions/2026-01-01/request.json", { skillPath: "/tmp/old", auftrag: "Alt", provider: "codex", extraTasks: ["A", "B"], attemptTimeoutMs: 600_000 });
    expect(await readSavedSettings()).toMatchObject({
      connections: [presetConnection("codex")], defaults: { attemptTimeoutMin: 10 }, tab: { task: "Alt", extraTasks: "A\nB" },
    });
  });

  it("is empty without settings and sessions", async () => {
    expect(await readSavedSettings()).toBeNull();
  });
});
