import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_BUDGET } from "../shared/budget";
import { presetConnection, type Connection } from "../shared/connection";
import { LocalizedError } from "../shared/localized-error";
import { settingsFromRequest } from "../shared/train-request";
import type { SessionEvent, TrainRequest } from "../shared/types";

const mocks = vi.hoisted(() => ({
  handlers: new Map<string, (...args: any[]) => Promise<any>>(),
  raw: new Map<string, (...args: any[]) => Promise<any>>(),
  sender: { senderFrame: { url: "" } },
  openPath: vi.fn(),
  setMenu: vi.fn(),
  userData: "",
  propose: vi.fn(),
  derive: vi.fn(),
  execute: vi.fn(),
  compatibleModels: vi.fn(),
  compatibleExecute: vi.fn(),
  compatiblePropose: vi.fn(),
  compatibleDerive: vi.fn(),
  codexPropose: vi.fn(),
  codexDerive: vi.fn(),
  codexExecute: vi.fn(),
  codexAuth: vi.fn(),
  codexLogin: vi.fn(),
  codexModels: vi.fn(),
  verify: vi.fn(),
  attempt: vi.fn(),
  openDialog: vi.fn(),
  saveDialog: vi.fn(),
  languages: ["de-CH"],
}));
vi.mock("electron", () => ({
  app: { name: "Skill Trainer", getPath: () => mocks.userData, getPreferredSystemLanguages: () => mocks.languages },
  Menu: { buildFromTemplate: (template: unknown) => template, setApplicationMenu: mocks.setMenu },
  ipcMain: { handle: (name: string, fn: (...args: any[]) => Promise<any>) => {
    mocks.raw.set(name, fn);
    mocks.handlers.set(name, (_event: unknown, ...args: any[]) => fn(mocks.sender, ...args));
  } },
  dialog: { showOpenDialog: mocks.openDialog, showSaveDialog: mocks.saveDialog }, shell: { openPath: mocks.openPath },
}));
vi.mock("../trainer/cursor-runner", () => ({
  proposeWithCursor: mocks.propose,
  deriveSkillFields: mocks.derive,
  executeAgent: mocks.execute,
}));
vi.mock("../trainer/codex-runner", () => ({
  proposeWithCodex: mocks.codexPropose,
  deriveFieldsWithCodex: mocks.codexDerive,
  executeWithCodex: mocks.codexExecute,
}));
vi.mock("../trainer/codex-account", () => ({
  readCodexAuth: mocks.codexAuth,
  loginCodex: mocks.codexLogin,
  listCodexModels: mocks.codexModels,
}));
vi.mock("../trainer/openai-runner", () => ({ listCompatibleModels: mocks.compatibleModels, executeCompatibleAgent: mocks.compatibleExecute }));
vi.mock("../trainer/compatible-runner", () => ({ proposeWithCompatible: mocks.compatiblePropose, deriveFieldsWithCompatible: mocks.compatibleDerive }));
vi.mock("../trainer/attempt", () => ({ performAttempt: mocks.attempt }));
vi.mock("../trainer/verify", () => ({ runVerify: mocks.verify }));
vi.mock("../trainer/isolate", () => ({
  assertSafeWorkspace: vi.fn(),
  isolateWorkspace: async (_source: string, dir: string) => ({ dir, cleanup: async () => undefined }),
  createEmptyRepo: async (dir: string) => ({ dir, cleanup: async () => undefined }),
}));
import { attachWindow, registerBackend } from "./ipc";
import { rendererEntry } from "./app-origin";

let root: string;
const events: SessionEvent[] = [];
const document = "---\nname: parser-helper\ndescription: Handle parser work.\n---\n\n# Parser\nUse references and scripts.\n";

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "skill-session-"));
  mocks.userData = path.join(root, "sessions-data");
  mocks.propose.mockReset();
  mocks.derive.mockReset();
  mocks.execute.mockReset();
  mocks.compatibleModels.mockReset();
  mocks.compatibleExecute.mockReset();
  mocks.compatiblePropose.mockReset();
  mocks.compatibleDerive.mockReset();
  mocks.codexPropose.mockReset();
  mocks.codexDerive.mockReset();
  mocks.codexExecute.mockReset();
  mocks.codexAuth.mockReset();
  mocks.codexLogin.mockReset();
  mocks.codexModels.mockReset();
  mocks.verify.mockReset();
  mocks.attempt.mockReset();
  mocks.openDialog.mockReset();
  mocks.saveDialog.mockReset();
  mocks.languages = ["de-CH"];
  mocks.sender.senderFrame.url = rendererEntry().href;
  mocks.openPath.mockReset().mockResolvedValue("");
  events.length = 0;
  await fs.mkdir(path.join(root, "project"), { recursive: true });
  registerBackend();
  await mocks.handlers.get("locale:load")!();
  attachWindow({ on: () => undefined, isDestroyed: () => false, webContents: { send: (_name: string, event: SessionEvent) => events.push(event) } } as never);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await fs.rm(root, { recursive: true, force: true });
});

/** Both roles on one connection, as the training form sends them. */
function roles(connection: Connection, targetModel: string, optimizerModel = targetModel): Pick<TrainRequest, "target" | "optimizer"> {
  return { target: { connection, model: targetModel }, optimizer: { connection, model: optimizerModel } };
}
function request(overrides: Partial<TrainRequest> = {}): TrainRequest {
  return { workflow: "create", trainAfterDraft: false, skillName: "parser-helper", skillBrief: "Prepare parser procedures.",
    budget: DEFAULT_BUDGET, runBudget: 48, skillScope: "general",
    skillPath: path.join(root, "new-skill"), workspacePath: path.join(root, "project"), task: "", extraTasks: "", verifyMode: "command", verifyCommand: "",
    ...roles(presetConnection("cursor"), "composer-2.5"), steps: 1, trainBatch: 1, selectionRepeats: 1, concurrency: 1,
    learningRate: 3, slowUpdate: false, gateOnEmptyRepo: false, attemptTimeoutMin: 12, verifyTimeoutSec: 180, ...overrides };
}
function start(input: TrainRequest, sessionId = "tab") {
  return mocks.handlers.get("trainer:start")!(null, input, sessionId) as Promise<{ sessionDir: string; sessionId: string }>;
}
function writeBack(sessionId = "tab") {
  return mocks.handlers.get("trainer:writeBack")!(null, sessionId);
}
function lastSummary() {
  const done = events.slice().reverse().find((event) => event.type === "done");
  if (!done || done.type !== "done") throw new Error("No summary");
  return done.summary;
}
function proposal() {
  return { reasoning: "Supply the complete helper.", edits: [], slow: null, files: [
    { op: "write", path: "SKILL.md", content: document },
    { op: "write", path: "scripts/run.sh", content: "#!/bin/sh\nprintf done\n", executable: true },
  ] };
}

describe("skill workflow IPC", () => {
  it("creates a draft in the session and writes the new folder only on apply", async () => {
    const input = request();
    mocks.propose.mockResolvedValue(proposal());
    const result = await start(input);
    await expect(fs.stat(input.skillPath)).rejects.toMatchObject({ code: "ENOENT" });
    expect(lastSummary()).toMatchObject({ workflow: "create", fineTuned: false, originalSkill: "", bestSkill: document });
    expect(mocks.attempt).not.toHaveBeenCalled();
    expect(mocks.verify).not.toHaveBeenCalled();
    expect(await fs.readFile(path.join(result.sessionDir, "best-skill/SKILL.md"), "utf8")).toBe(document);
    const saved = await writeBack();
    expect(saved.backupPath).toBeNull();
    expect(await fs.readFile(path.join(input.skillPath, "SKILL.md"), "utf8")).toBe(document);
    await expect(writeBack()).rejects.toThrow(/existiert schon/);
  });

  it("keeps an existing skill untouched until apply, then backs up and deletes old references", async () => {
    const skillPath = path.join(root, "existing");
    await fs.mkdir(skillPath);
    await fs.writeFile(path.join(skillPath, "SKILL.md"), "---\nname: old\ndescription: Old procedure.\n---\nOld procedure.\n");
    await fs.writeFile(path.join(skillPath, "old.md"), "obsolete");
    mocks.propose.mockResolvedValue({ ...proposal(), files: [...proposal().files, { op: "delete", path: "old.md", content: "" }] });
    await start(request({ workflow: "pretrain", skillPath }));
    expect(await fs.readFile(path.join(skillPath, "old.md"), "utf8")).toBe("obsolete");
    const saved = await writeBack();
    expect(await fs.readFile(path.join(saved.backupPath, "old.md"), "utf8")).toBe("obsolete");
    await expect(fs.stat(path.join(skillPath, "old.md"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("stops before fine-tuning when the project copy already passes the check", async () => {
    const workspacePath = path.join(root, "project");
    mocks.propose.mockResolvedValue(proposal());
    mocks.verify.mockResolvedValue({ exitCode: 0, output: "already green" });
    await start(request({ trainAfterDraft: true, workspacePath, task: "Implement the parser.", verifyCommand: "npm test" }));
    expect(lastSummary()).toMatchObject({ fineTuned: false, draft: { kind: "create" } });
    expect(lastSummary().error).toContain("frischen Kopie schon erfolgreich");
    expect(mocks.attempt).not.toHaveBeenCalled();
  });

  it("stops before fine-tuning when an empty repository already passes the check", async () => {
    const workspacePath = path.join(root, "project");
    mocks.propose.mockResolvedValue(proposal());
    mocks.verify.mockResolvedValue({ exitCode: 0, output: "already green" });
    await start(request({ trainAfterDraft: true, gateOnEmptyRepo: true, workspacePath, task: "Implement the parser.", verifyCommand: "npm test" }));
    expect(lastSummary()).toMatchObject({ fineTuned: false, draft: { kind: "create" } });
    expect(lastSummary().error).toContain("leeren Repository schon erfolgreich");
    expect(mocks.attempt).not.toHaveBeenCalled();
  });

  it("uses the draft as the fine-tuning baseline and saves the gated winner", async () => {
    const workspacePath = path.join(root, "project");
    mocks.propose.mockResolvedValueOnce(proposal()).mockResolvedValueOnce({ reasoning: "Use the documented command.", slow: null,
      edits: [{ op: "append", target: "", content: "Run npm test before editing." }], files: [] });
    mocks.verify.mockResolvedValue({ exitCode: 1, output: "not done yet" });
    mocks.attempt.mockImplementation(async (input) => ({ runId: input.runId, phase: input.phase, ground: input.ground,
      taskPrompt: input.taskPrompt, summary: "done", diffStat: "", keptWorkspace: null,
      score: { hard: 1, soft: input.skill.includes("npm test") ? 1 : 0.5,
        gate: input.skill.includes("npm test") ? 1 : 0.925, verifyExitCode: 0, verifyOutput: "ok",
        toolCalls: input.skill.includes("npm test") ? 1 : 8, durationMs: 1, status: "finished" } }));
    const input = request({ trainAfterDraft: true, workspacePath, task: "Implement the parser.", verifyCommand: "npm test" });
    await start(input);
    expect(mocks.attempt.mock.calls[0][0].skill).toBe(document);
    expect(lastSummary()).toMatchObject({ fineTuned: true, originalSkill: "", draft: { skill: document },
      best: { passes: 1, toolCalls: 1 }, baseline: { passes: 1, toolCalls: 8 } });
    expect(lastSummary().bestSkill).toContain("Run npm test before editing.");
    expect(events.filter((event) => event.type === "done")).toHaveLength(1);
    await writeBack();
    expect(await fs.readFile(path.join(input.skillPath, "SKILL.md"), "utf8")).toContain("Run npm test before editing.");
  });

  it("lists manifest scenarios and records the training state once the changes are applied", async () => {
    const workspacePath = path.join(root, "project");
    const skillPath = path.join(workspacePath, "skills", "parser-helper");
    await fs.mkdir(skillPath, { recursive: true });
    await fs.writeFile(path.join(skillPath, "SKILL.md"), document);
    const call = (channel: string, ...args: unknown[]) => mocks.handlers.get(channel)!(null, ...args);
    const input = request({ workflow: "train", trainAfterDraft: true, skillPath, workspacePath, scenarioId: "parser",
      task: "Implement the parser.", verifyCommand: "npm test" });
    const scenario = async () => (await call("project:load", workspacePath)).skills[0].scenarios[0];

    const settings = (changes: Partial<TrainRequest> = {}) => settingsFromRequest(null, { ...input, ...changes });

    expect(await call("project:init", workspacePath, settings())).toMatchObject({ skills: [{ key: "skills/parser-helper", scenarios: [] }] });
    await expect(call("project:init", workspacePath, settings())).rejects.toThrow(/schon eine Metadatei/);
    await expect(call("project:scenario", settings({ scenarioId: "Not valid" }))).rejects.toThrow(/Szenario-ID/);
    await expect(call("project:scenario", settings({ verifyCommand: "" }))).rejects.toThrow(/Auftrag und eine Prüfung/);
    expect(await call("project:scenario", settings())).toEqual({ scenarioId: "parser",
      manifestPath: path.join(await fs.realpath(workspacePath), ".skill-trainer", "project.yaml") });
    expect(await scenario()).toMatchObject({ status: "untrained", scenario: { id: "parser", task: "Implement the parser.",
      settings: { target: { provider: "cursor", model: "composer-2.5" }, training: { steps: 1, batch: 1, gateRepeats: 1, concurrency: 1 } } } });

    mocks.propose.mockResolvedValueOnce({ reasoning: "Use the documented command.", slow: null,
      edits: [{ op: "append", target: "", content: "Run npm test before editing." }], files: [] });
    mocks.verify.mockResolvedValue({ exitCode: 1, output: "not done yet" });
    mocks.attempt.mockImplementation(async (attempt) => ({ runId: attempt.runId, phase: attempt.phase, ground: attempt.ground,
      taskPrompt: attempt.taskPrompt, summary: "done", diffStat: "", keptWorkspace: null,
      score: { hard: 1, soft: 1, gate: 1, verifyExitCode: 0, verifyOutput: "ok",
        toolCalls: attempt.skill.includes("npm test") ? 1 : 8, durationMs: 1, status: "finished" } }));
    await start(input);
    expect(await scenario()).toMatchObject({ status: "untrained" });
    const saved = await writeBack();
    expect(saved.stateNote).toMatch(/^Trainingsstand gespeichert: .*state\.json$/);
    expect(await scenario()).toMatchObject({ status: "current", record: { improved: true,
      target: { provider: "cursor", model: "composer-2.5" }, baseline: { passes: 1, toolCalls: 8 }, best: { passes: 1, toolCalls: 1 } } });

    mocks.propose.mockResolvedValue({ reasoning: "Nothing to add.", slow: null, edits: [], files: [] });
    await start({ ...input, ...roles(presetConnection("cursor"), "composer-3") });
    expect(events.some((event) => event.type === "log" && event.message.startsWith("Trainingsstand gespeichert"))).toBe(true);
    expect(await scenario()).toMatchObject({ status: "stale", reasons: ["target"], record: { improved: false, target: { model: "composer-3" } } });
  });

  it("leaves a project without a manifest untouched", async () => {
    const workspacePath = path.join(root, "project");
    mocks.propose.mockResolvedValue(proposal());
    await start(request({ scenarioId: "parser", skillPath: path.join(workspacePath, "skills", "parser-helper") }));
    expect((await writeBack()).stateNote).toBeNull();
    await expect(fs.stat(path.join(workspacePath, ".skill-trainer"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("runs two trainings at once and keeps their results apart", async () => {
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    mocks.propose.mockImplementation(async () => {
      await gate;
      return proposal();
    });
    const otherPath = path.join(root, "other-skill");
    const first = start(request(), "one");
    const second = start(request({ skillName: "other-skill", skillPath: otherPath }), "two");
    await expect(start(request(), "one")).rejects.toThrow(/läuft schon/);
    await vi.waitFor(() => {
      expect(events.some((event) => event.sessionId === "one")).toBe(true);
      expect(events.some((event) => event.sessionId === "two")).toBe(true);
    });
    release?.();
    const [left, right] = await Promise.all([first, second]);
    expect(left.sessionId).toBe("one");
    expect(right.sessionId).toBe("two");
    expect(left.sessionDir).not.toBe(right.sessionDir);
    expect(events.filter((event) => event.type === "done").map((event) => event.sessionId).sort()).toEqual(["one", "two"]);
    await writeBack("one");
    await writeBack("two");
    expect(await fs.readFile(path.join(root, "new-skill", "SKILL.md"), "utf8")).toBe(document);
    expect(await fs.readFile(path.join(otherPath, "SKILL.md"), "utf8")).toBe(document);
  });

  it("asks the selected model to fill goal and assignment from the skill", async () => {
    const skill = path.join(root, "skills", "parser");
    await fs.mkdir(skill, { recursive: true });
    await fs.writeFile(path.join(skill, "SKILL.md"), "---\nname: parser\ndescription: Parse logs.\n---\n\n# Parser\nRead the log format first.\n");
    mocks.derive.mockResolvedValue({ goal: "Logs zuverlässig lesen.", task: "Parse logs/app.log zu einer Tabelle." });
    const result = await mocks.handlers.get("skill:derive")!(null, skill, "composer-2.5");
    expect(result).toEqual({ goal: "Logs zuverlässig lesen.", task: "Parse logs/app.log zu einer Tabelle." });
    expect(mocks.derive).toHaveBeenCalledWith(expect.objectContaining({
      model: "composer-2.5",
      skill: expect.stringContaining("Read the log format first."),
    }));
    const usage = { inputTokens: 10, cachedInputTokens: 0, outputTokens: 2 };
    mocks.derive.mockImplementation(async (input: { onUsage: (next: typeof usage) => void }) => {
      input.onUsage(usage);
      input.onUsage(usage);
      return { goal: "G", task: "T" };
    });
    expect(await mocks.handlers.get("skill:derive")!(null, skill, "composer-2.5")).toEqual({ goal: "G", task: "T", usage: { ...usage, inputTokens: 20, outputTokens: 4 } });
    await expect(mocks.handlers.get("skill:derive")!(null, skill, "  ")).rejects.toThrow(/Modell/);
    await expect(mocks.handlers.get("skill:derive")!(null, path.join(root, "missing"), "composer-2.5")).rejects.toThrow(/existiert nicht/);
  });
});


describe("language preferences IPC", () => {
  it("detects a supported system language and uses English as fallback", async () => {
    mocks.languages = ["pt-BR", "fr-CH"];
    registerBackend();
    expect(await mocks.handlers.get("locale:load")!()).toBe("fr");
    mocks.languages = ["pt-BR"];
    registerBackend();
    expect(await mocks.handlers.get("locale:load")!()).toBe("en");
  });

  it("persists the selected language independently and broadcasts it to the window", async () => {
    const send = vi.fn();
    attachWindow({ on: () => undefined, isDestroyed: () => false, webContents: { send } } as never);
    await mocks.handlers.get("locale:save")!(null, "it");
    expect(send).toHaveBeenCalledWith("locale:changed", "it");
    expect(mocks.setMenu).toHaveBeenLastCalledWith(expect.arrayContaining([expect.objectContaining({ submenu: expect.arrayContaining([expect.objectContaining({ label: "Impostazioni…" })]) })]));
    expect(JSON.parse(await fs.readFile(path.join(mocks.userData, "preferences.json"), "utf8"))).toEqual({ locale: "it" });
    await expect(fs.stat(path.join(mocks.userData, "settings.json"))).rejects.toMatchObject({ code: "ENOENT" });
    registerBackend();
    expect(await mocks.handlers.get("locale:load")!()).toBe("it");
  });

  it("rejects unsupported languages without changing the preference", async () => {
    await expect(mocks.handlers.get("locale:save")!(null, "xx")).rejects.toThrow("Nicht unterstützte Sprache");
    expect(await mocks.handlers.get("locale:load")!()).toBe("de");
  });

  it("uses system detection when a saved preference is invalid", async () => {
    await fs.mkdir(mocks.userData, { recursive: true });
    await fs.writeFile(path.join(mocks.userData, "preferences.json"), JSON.stringify({ locale: "xx" }));
    mocks.languages = ["nl-BE"];
    registerBackend();
    expect(await mocks.handlers.get("locale:load")!()).toBe("nl");
  });

  it("localizes native file dialogs using the selected language", async () => {
    mocks.openDialog.mockResolvedValue({ canceled: true, filePaths: [] });
    mocks.saveDialog.mockResolvedValue({ canceled: true });
    await mocks.handlers.get("locale:save")!(null, "es");
    await mocks.handlers.get("dialog:skill")!();
    expect(mocks.openDialog).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ title: "Elegir una carpeta de skill o SKILL.md" }));
    await mocks.handlers.get("dialog:folder")!();
    expect(mocks.openDialog).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ title: "Elegir una carpeta de proyecto" }));
    await mocks.handlers.get("dialog:skill-destination")!();
    expect(mocks.saveDialog).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ title: "Definir la nueva carpeta del skill", buttonLabel: "Elegir destino" }));
  });
});


describe("localized diagnostic IPC", () => {
  it("resolves low-level skill errors in the saved UI language before IPC serialization", async () => {
    await mocks.handlers.get("locale:save")!(null, "fr");
    await expect(mocks.handlers.get("skill:read")!(null, path.join(root, "missing-skill")))
      .rejects.toThrow("Le chemin du skill n’existe pas.");
  });
});


describe("localized skill analysis IPC", () => {
  it("passes the selected language to analysis and preserves the generated field values", async () => {
    const skill = path.join(root, "parser");
    await fs.mkdir(skill);
    await fs.writeFile(path.join(skill, "SKILL.md"), document);
    await mocks.handlers.get("locale:save")!(null, "nl");
    const fields = { goal: "Logbestanden lezen.", task: "Zet logs/app.log om naar een tabel." };
    mocks.derive.mockResolvedValue(fields);
    expect(await mocks.handlers.get("skill:derive")!(null, skill, "composer-2.5")).toEqual(fields);
    expect(mocks.derive).toHaveBeenCalledWith(expect.objectContaining({ locale: "nl", translate: expect.any(Function) }));
    await expect(mocks.handlers.get("skill:derive")!(null, skill, ""))
      .rejects.toThrow("Geen model geselecteerd.");
    mocks.derive.mockRejectedValue(new LocalizedError("runner.analysisFailed"));
    await expect(mocks.handlers.get("skill:derive")!(null, skill, "composer-2.5"))
      .rejects.toThrow("Analyse mislukt.");
  });
});

describe("Codex inference provider IPC", () => {
  it("uses Codex account and model endpoints and rejects unknown providers", async () => {
    const auth = { state: "logged-in", email: "trainer@example.com", via: "login" };
    const models = [{ id: "codex-model", label: "Codex model" }];
    mocks.codexAuth.mockResolvedValue(auth);
    mocks.codexLogin.mockResolvedValue(auth);
    mocks.codexModels.mockResolvedValue(models);
    await expect(mocks.handlers.get("auth:status")!(null, "codex")).resolves.toEqual(auth);
    await expect(mocks.handlers.get("auth:login")!(null, "codex")).resolves.toEqual(auth);
    await expect(mocks.handlers.get("models:list")!(null, "codex")).resolves.toEqual({ models });
    expect(mocks.codexLogin).toHaveBeenCalledWith(expect.any(Function));
    for (const channel of ["auth:status", "auth:login", "models:list"]) {
      await expect(mocks.handlers.get(channel)!(null, "unknown")).rejects.toThrow("Unbekannter Inference-Anbieter");
    }
  });

  it("reports a missing Codex executable without offering Cursor models", async () => {
    const missing = Object.assign(new Error("spawn codex ENOENT"), { code: "ENOENT" });
    mocks.codexAuth.mockRejectedValue(missing);
    mocks.codexModels.mockRejectedValue(missing);
    await expect(mocks.handlers.get("auth:status")!(null, "codex")).resolves.toMatchObject({ state: "error", message: expect.stringContaining("Codex CLI wurde nicht gefunden") });
    await expect(mocks.handlers.get("models:list")!(null, "codex")).resolves.toEqual({ models: [], error: expect.stringContaining("Codex CLI wurde nicht gefunden") });
  });

  it("uses Codex for skill analysis and draft generation and persists the provider", async () => {
    const skillPath = path.join(root, "existing");
    await fs.mkdir(skillPath);
    await fs.writeFile(path.join(skillPath, "SKILL.md"), document);
    const fields = { goal: "Parse logs.", task: "Create a parser." };
    mocks.codexDerive.mockResolvedValue(fields);
    await expect(mocks.handlers.get("skill:derive")!(null, skillPath, "codex-model", "codex")).resolves.toEqual(fields);
    expect(mocks.codexDerive).toHaveBeenCalledWith(expect.objectContaining({ model: "codex-model", skill: document }));
    expect(mocks.derive).not.toHaveBeenCalled();
    mocks.codexPropose.mockResolvedValue(proposal());
    const result = await start(request(roles(presetConnection("codex"), "codex-model", "codex-optimizer")));
    expect(mocks.codexPropose).toHaveBeenCalledWith(expect.objectContaining({ model: "codex-optimizer", kind: "create" }));
    expect(mocks.propose).not.toHaveBeenCalled();
    expect(lastSummary().bestSkill).toBe(document);
    const record = JSON.parse(await fs.readFile(path.join(result.sessionDir, "request.json"), "utf8"));
    expect(record).toMatchObject({ version: 2, target: { connection: { kind: "codex" }, model: "codex-model" }, optimizer: { model: "codex-optimizer" } });
    const settings = JSON.parse(await fs.readFile(path.join(mocks.userData, "settings.json"), "utf8"));
    expect(settings).toMatchObject({ version: 2, connections: [{ kind: "codex" }], tab: { target: { connectionId: "codex", model: "codex-model" } } });
  });

  it("records the usage of every agent by the role its call site gives it", async () => {
    const tokens = (inputTokens: number) => ({ inputTokens, cachedInputTokens: 0, outputTokens: 1 });
    mocks.codexPropose.mockImplementation(async (input) => {
      input.onUsage(tokens(100));
      return input.kind === "create" ? proposal() : { reasoning: "Keep it.", edits: [], files: [], slow: null };
    });
    mocks.codexExecute.mockImplementation(async (input) => {
      input.onUsage(tokens(10));
      const checks = path.join(input.cwd, ".skill-trainer/checks");
      await fs.mkdir(checks, { recursive: true });
      await fs.writeFile(path.join(checks, "run.sh"), "#!/bin/sh\nexit 1\n");
      return { status: "finished", finalText: "Authored", toolCalls: 1, transcript: "", durationMs: 1 };
    });
    mocks.verify.mockResolvedValue({ exitCode: 1, output: "not implemented" });
    mocks.attempt.mockImplementation(async (input) => {
      input.onUsage(tokens(1));
      return { runId: input.runId, phase: input.phase, ground: input.ground, taskPrompt: input.taskPrompt, summary: "done", diffStat: "", keptWorkspace: null,
        score: { hard: 1, soft: 1, gate: 1, verifyExitCode: 0, verifyOutput: "ok", toolCalls: 1, durationMs: 1, status: "finished" } };
    });
    const result = await start(request({ ...roles(presetConnection("codex"), "codex-model", "codex-optimizer"), trainAfterDraft: true, verifyMode: "agent", task: "Implement the parser." }));
    const usage = lastSummary().usage ?? [];
    expect(usage.find((run) => run.runId === "testskript")).toMatchObject({ role: "target", usage: tokens(10) });
    expect(usage.find((run) => run.runId === "baseline-1")).toMatchObject({ role: "target", usage: tokens(1) });
    expect(usage.filter((run) => run.role === "optimizer").map((run) => run.runId)).toEqual(["optimizer-1", "optimizer-2"]);
    expect(events.some((event) => event.type === "run_usage")).toBe(true);
    const saved = JSON.parse(await fs.readFile(path.join(result.sessionDir, "summary.json"), "utf8"));
    expect(saved.usage.totals.optimizer).toEqual({ inputTokens: 200, cachedInputTokens: 0, outputTokens: 2 });
    expect(saved.usage.runs).toHaveLength(usage.length);
  });

  it("routes test authoring, baseline, training and optimizer calls to Codex", async () => {
    mocks.codexPropose.mockResolvedValueOnce(proposal()).mockResolvedValue({ reasoning: "Keep it.", edits: [], files: [], slow: null });
    mocks.codexExecute.mockImplementation(async (input) => {
      const checks = path.join(input.cwd, ".skill-trainer/checks");
      await fs.mkdir(checks, { recursive: true });
      await fs.writeFile(path.join(checks, "run.sh"), "#!/bin/sh\nexit 1\n");
      return { status: "finished", finalText: "Authored", toolCalls: 1, transcript: "", durationMs: 1 };
    });
    mocks.verify.mockResolvedValue({ exitCode: 1, output: "not implemented" });
    mocks.attempt.mockImplementation(async (input) => ({ runId: input.runId, phase: input.phase, ground: input.ground,
      taskPrompt: input.taskPrompt, summary: "done", diffStat: "", keptWorkspace: null,
      score: { hard: 1, soft: 1, gate: 1, verifyExitCode: 0, verifyOutput: "ok", toolCalls: 1, durationMs: 1, status: "finished" } }));
    await start(request({ ...roles(presetConnection("codex"), "codex-model", "codex-optimizer"), trainAfterDraft: true, verifyMode: "agent", task: "Implement the parser." }));
    expect(lastSummary().error).toBeUndefined();
    expect(mocks.codexExecute).toHaveBeenCalledWith(expect.objectContaining({ model: "codex-model", settingSources: [] }));
    expect(mocks.attempt).toHaveBeenCalled();
    for (const [input] of mocks.attempt.mock.calls) {
      expect(input.execute).toBe(mocks.codexExecute);
      expect(input.model).toBe("codex-model");
    }
    expect(mocks.codexPropose).toHaveBeenCalledWith(expect.objectContaining({ kind: "step", model: "codex-optimizer" }));
    expect(mocks.propose).not.toHaveBeenCalled();
  });
});

describe("compatible providers alongside Codex", () => {
  it("loads endpoint model catalogs and reports credentials without starting a browser login", async () => {
    const config = { kind: "openai", baseUrl: "https://example.test/v1", apiKeyEnv: "TRAINER_TEST_KEY" };
    vi.stubEnv("TRAINER_TEST_KEY", "");
    await expect(mocks.handlers.get("auth:status")!(null, config)).resolves.toMatchObject({ state: "logged-out", message: expect.stringContaining("TRAINER_TEST_KEY") });
    vi.stubEnv("TRAINER_TEST_KEY", "test-key");
    await expect(mocks.handlers.get("auth:login")!(null, config)).resolves.toMatchObject({ state: "logged-in", via: "env" });
    await expect(mocks.handlers.get("auth:status")!(null, { kind: "ollama" })).resolves.toMatchObject({ state: "logged-in", via: "none" });
    mocks.compatibleModels.mockResolvedValue([{ id: "endpoint-model", label: "Endpoint model" }]);
    await expect(mocks.handlers.get("models:list")!(null, config)).resolves.toEqual({ models: [{ id: "endpoint-model", label: "Endpoint model" }] });
    expect(mocks.compatibleModels).toHaveBeenCalledWith(config);
    expect(mocks.codexAuth).not.toHaveBeenCalled();
    expect(mocks.codexLogin).not.toHaveBeenCalled();
    mocks.compatibleModels.mockRejectedValue(new Error("offline"));
    await expect(mocks.handlers.get("models:list")!(null, config)).resolves.toEqual({ models: [], error: "offline" });
  });

  it("reports malformed key variable names instead of reading them", async () => {
    const config = { kind: "compatible", baseUrl: "http://localhost:8000/v1", apiKeyEnv: "not-valid" };
    await expect(mocks.handlers.get("auth:status")!(null, config)).resolves.toMatchObject({ state: "error", message: expect.stringContaining("Ungültiger Name") });
  });

  it("preserves endpoint configuration for analysis and optimization", async () => {
    const provider = { kind: "ollama" as const, baseUrl: "http://localhost:11435/v1", apiKeyEnv: "" };
    const skillPath = path.join(root, "existing");
    await fs.mkdir(skillPath);
    await fs.writeFile(path.join(skillPath, "SKILL.md"), document);
    mocks.compatibleDerive.mockResolvedValue({ goal: "Parse logs.", task: "Create a parser." });
    await mocks.handlers.get("skill:derive")!(null, skillPath, "local-model", provider);
    expect(mocks.compatibleDerive).toHaveBeenCalledWith(expect.objectContaining({ provider, model: "local-model" }));
    mocks.compatiblePropose.mockResolvedValue(proposal());
    await start(request(roles({ ...presetConnection("ollama"), ...provider }, "local-model", "local-optimizer")));
    expect(mocks.compatiblePropose).toHaveBeenCalledWith(expect.objectContaining({ provider, model: "local-optimizer" }));
    expect(lastSummary().error).toBeUndefined();
    expect(mocks.codexPropose).not.toHaveBeenCalled();
    expect(mocks.codexDerive).not.toHaveBeenCalled();
    expect(mocks.propose).not.toHaveBeenCalled();
    expect(mocks.derive).not.toHaveBeenCalled();
  });

  it("passes endpoint configuration through check authoring and attempt callbacks", async () => {
    const provider = { kind: "compatible" as const, baseUrl: "http://localhost:9000/v1", apiKeyEnv: "" };
    mocks.compatiblePropose.mockResolvedValueOnce(proposal()).mockResolvedValue({ reasoning: "Keep it.", edits: [], files: [], slow: null });
    mocks.compatibleExecute.mockImplementation(async (input) => {
      const checks = path.join(input.cwd, ".skill-trainer/checks");
      await fs.mkdir(checks, { recursive: true });
      await fs.writeFile(path.join(checks, "run.sh"), "#!/bin/sh\nexit 1\n");
      return { status: "finished", finalText: "Authored", toolCalls: 1, transcript: "", durationMs: 1 };
    });
    mocks.verify.mockResolvedValue({ exitCode: 1, output: "not implemented" });
    mocks.attempt.mockImplementation(async (input) => {
      await input.execute({ cwd: path.join(root, "attempt"), model: input.model, prompt: "task", signal: input.signal, timeoutMs: 1000 });
      return { runId: input.runId, phase: input.phase, ground: input.ground, taskPrompt: input.taskPrompt, summary: "done", diffStat: "", keptWorkspace: null,
        score: { hard: 1, soft: 1, gate: 1, verifyExitCode: 0, verifyOutput: "ok", toolCalls: 1, durationMs: 1, status: "finished" } };
    });
    await start(request({ ...roles({ ...presetConnection("compatible"), ...provider }, "local-model", "local-optimizer"), trainAfterDraft: true, verifyMode: "agent", task: "Implement the parser." }));
    expect(lastSummary().error).toBeUndefined();
    expect(mocks.compatibleExecute.mock.calls.length).toBeGreaterThan(1);
    for (const [input] of mocks.compatibleExecute.mock.calls) expect(input).toMatchObject({ provider, model: "local-model" });
    expect(mocks.codexExecute).not.toHaveBeenCalled();
    expect(mocks.execute).not.toHaveBeenCalled();
  });
});

describe("separate connections per role", () => {
  it("runs the target model on its endpoint and the optimizer on Codex, and names both in the report", async () => {
    const openrouter = presetConnection("openrouter");
    const endpoint = { kind: "openrouter", baseUrl: openrouter.baseUrl, apiKeyEnv: openrouter.apiKeyEnv };
    mocks.codexPropose.mockResolvedValueOnce(proposal()).mockResolvedValue({ reasoning: "Keep it.", edits: [], files: [], slow: null });
    mocks.compatibleExecute.mockImplementation(async (input) => {
      const checks = path.join(input.cwd, ".skill-trainer/checks");
      await fs.mkdir(checks, { recursive: true });
      await fs.writeFile(path.join(checks, "run.sh"), "#!/bin/sh\nexit 1\n");
      return { status: "finished", finalText: "Authored", toolCalls: 1, transcript: "", durationMs: 1 };
    });
    mocks.verify.mockResolvedValue({ exitCode: 1, output: "not implemented" });
    mocks.attempt.mockImplementation(async (input) => {
      await input.execute({ cwd: path.join(root, "attempt"), model: input.model, prompt: "task", signal: input.signal, timeoutMs: 1000 });
      return { runId: input.runId, phase: input.phase, ground: input.ground, taskPrompt: input.taskPrompt, summary: "done", diffStat: "", keptWorkspace: null,
        score: { hard: 1, soft: 1, gate: 1, verifyExitCode: 0, verifyOutput: "ok", toolCalls: 1, durationMs: 1, status: "finished" } };
    });
    const result = await start(request({
      target: { connection: openrouter, model: "qwen/qwen3-32b" }, optimizer: { connection: presetConnection("codex"), model: "codex-optimizer" },
      trainAfterDraft: true, verifyMode: "agent", task: "Implement the parser.",
    }));
    expect(lastSummary().error).toBeUndefined();
    expect(mocks.compatibleExecute.mock.calls.length).toBeGreaterThan(1);
    for (const [input] of mocks.compatibleExecute.mock.calls) expect(input).toMatchObject({ provider: endpoint, model: "qwen/qwen3-32b" });
    expect(mocks.codexPropose).toHaveBeenCalledWith(expect.objectContaining({ kind: "create", model: "codex-optimizer" }));
    expect(mocks.codexPropose).toHaveBeenCalledWith(expect.objectContaining({ kind: "step", model: "codex-optimizer" }));
    expect(mocks.codexExecute).not.toHaveBeenCalled();
    expect(mocks.compatiblePropose).not.toHaveBeenCalled();
    const roles = { target: { provider: "OpenRouter", model: "qwen/qwen3-32b" }, optimizer: { provider: "Codex App Server", model: "codex-optimizer" } };
    expect(lastSummary().roles).toEqual(roles);
    const record = JSON.parse(await fs.readFile(path.join(result.sessionDir, "request.json"), "utf8"));
    expect(record).toMatchObject({ target: { connection: { kind: "openrouter" } }, optimizer: { connection: { kind: "codex" } } });
    const saved = JSON.parse(await fs.readFile(path.join(result.sessionDir, "summary.json"), "utf8"));
    expect(saved.roles).toEqual(roles);
  });

  it("names only the optimizer in the report of a draft without fine-tuning", async () => {
    mocks.propose.mockResolvedValue(proposal());
    await start(request({ target: { connection: presetConnection("openrouter"), model: "" }, optimizer: { connection: presetConnection("cursor"), model: "composer-2.5" } }));
    expect(lastSummary().roles).toEqual({ optimizer: { provider: "Cursor", model: "composer-2.5" } });
  });
});

describe("IPC boundary", () => {
  it("rejects calls from frames outside the app renderer", async () => {
    for (const event of [{ senderFrame: { url: "https://evil.example/" } }, { senderFrame: { url: "file:///tmp/evil.html" } }, { senderFrame: null }, null]) {
      await expect(mocks.raw.get("settings:load")!(event)).rejects.toThrow(/Absender/);
    }
    await expect(mocks.raw.get("locale:load")!({ senderFrame: { url: `${rendererEntry().href}?picker=runs` } })).resolves.toBe("de");
  });

  it("opens only folders the backend reported", async () => {
    await expect(mocks.handlers.get("shell:open")!(null, "/Applications/Calculator.app")).rejects.toThrow(/nicht geöffnet/);
    expect(mocks.openPath).not.toHaveBeenCalled();
    const { sessionDir } = await start(request());
    await mocks.handlers.get("shell:open")!(null, sessionDir);
    expect(mocks.openPath).toHaveBeenCalledWith(sessionDir);
    await expect(mocks.handlers.get("shell:open")!(null, path.join(sessionDir, "best-skill"))).rejects.toThrow(/nicht geöffnet/);
  });
});
