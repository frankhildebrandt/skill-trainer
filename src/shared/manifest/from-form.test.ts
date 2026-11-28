import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../settings";
import { defaultsOfForm, fieldsOfForm, sourcesOfSkills } from "./from-form";
import { fieldsOfScenario, scenarioOfFields } from "./scenario-fields";

describe("fieldsOfForm", () => {
  it("trims the task, splits extra tasks into lines and drops the command of an agent check", () => {
    const form = { ...DEFAULT_SETTINGS, task: "  Do it.\n", extraTasks: " a \n\n b ", verifyMode: "agent" as const, verifyCommand: "npm test" };
    expect(fieldsOfForm(form)).toEqual({ task: "Do it.", extraTasks: ["a", "b"], verifyMode: "agent", verifyCommand: "", gateOnEmptyRepo: false });
  });

  it("round-trips through a manifest scenario", () => {
    const fields = fieldsOfForm({ ...DEFAULT_SETTINGS, task: "Do it.", extraTasks: "a\nb", verifyCommand: "npm test", gateOnEmptyRepo: true });
    const scenario = scenarioOfFields("one", fields);
    expect(scenario).toEqual({ id: "one", task: "Do it.", extraTasks: ["a", "b"], verify: { command: "npm test" }, gateOnEmptyRepo: true });
    expect(fieldsOfScenario(scenario)).toEqual(fields);
  });
});

describe("defaultsOfForm", () => {
  it("writes a preset provider as its bare kind", () => {
    const form = { ...DEFAULT_SETTINGS, provider: { kind: "anthropic" as const, baseUrl: "", apiKeyEnv: "ANTHROPIC_API_KEY" }, targetModel: "claude-opus-5-5", optimizerModel: "" };
    expect(defaultsOfForm(form)).toEqual({
      target: { provider: "anthropic", model: "claude-opus-5-5" },
      training: { steps: 2, batch: 2, gateRepeats: 3, concurrency: 2 },
    });
  });

  it("keeps endpoint details that differ from the presets, but never a key", () => {
    const form = { ...DEFAULT_SETTINGS, provider: { kind: "compatible" as const, baseUrl: "https://llm.example/v1", apiKeyEnv: "LLM_KEY" } };
    expect(defaultsOfForm(form).target?.provider).toEqual({ kind: "compatible", baseUrl: "https://llm.example/v1", apiKeyEnv: "LLM_KEY" });
  });
});

describe("sourcesOfSkills", () => {
  it("uses the parent folders of the skills", () => {
    expect(sourcesOfSkills(["skills/a", "skills/b", ".cursor/skills/c"])).toEqual([{ path: ".cursor/skills" }, { path: "skills" }]);
  });

  it("leaves the sources open when a skill lies at the top level", () => {
    expect(sourcesOfSkills(["skills/a", "tool"])).toEqual([]);
    expect(sourcesOfSkills(["."])).toEqual([]);
  });
});
