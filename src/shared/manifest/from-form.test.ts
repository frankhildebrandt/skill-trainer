import { describe, expect, it } from "vitest";
import { presetConnection, type Connection } from "../connection";
import type { FormState } from "../form-state";
import { DEFAULT_SETTINGS, formFromSettings } from "../settings";
import { defaultsOfForm, fieldsOfForm, sourcesOfSkills } from "./from-form";
import { fieldsOfScenario, scenarioOfFields } from "./scenario-fields";

const base: FormState = formFromSettings(DEFAULT_SETTINGS);

describe("fieldsOfForm", () => {
  it("trims the task, splits extra tasks into lines and drops the command of an agent check", () => {
    const form = { ...base, task: "  Do it.\n", extraTasks: " a \n\n b ", verifyMode: "agent" as const, verifyCommand: "npm test" };
    expect(fieldsOfForm(form)).toEqual({ task: "Do it.", extraTasks: ["a", "b"], verifyMode: "agent", verifyCommand: "", gateOnEmptyRepo: false });
  });

  it("round-trips through a manifest scenario", () => {
    const fields = fieldsOfForm({ ...base, task: "Do it.", extraTasks: "a\nb", verifyCommand: "npm test", gateOnEmptyRepo: true });
    const scenario = scenarioOfFields("one", fields);
    expect(scenario).toEqual({ id: "one", task: "Do it.", extraTasks: ["a", "b"], verify: { command: "npm test" }, gateOnEmptyRepo: true });
    expect(fieldsOfScenario(scenario)).toEqual(fields);
  });
});

describe("defaultsOfForm", () => {
  it("writes the target's preset connection as a bare provider kind", () => {
    const form = { ...base, target: { connectionId: "anthropic", model: "claude-opus-5-5" }, optimizer: { connectionId: "anthropic", model: "" } };
    expect(defaultsOfForm(form, [presetConnection("cursor"), presetConnection("anthropic")])).toEqual({
      target: { provider: "anthropic", model: "claude-opus-5-5" },
      training: { steps: 2, batch: 2, gateRepeats: 3, concurrency: 2 },
    });
  });

  it("keeps endpoint details that differ from the presets, but neither the connection's name nor a key", () => {
    const remote: Connection = { ...presetConnection("compatible"), id: "remote", name: "Team server", baseUrl: "https://llm.example/v1", apiKeyEnv: "LLM_KEY" };
    const form = { ...base, target: { connectionId: "remote", model: "big" }, optimizer: { connectionId: "remote", model: "bigger" } };
    expect(defaultsOfForm(form, [remote])).toMatchObject({
      target: { provider: { kind: "compatible", baseUrl: "https://llm.example/v1", apiKeyEnv: "LLM_KEY" }, model: "big" },
      optimizer: { model: "bigger" },
    });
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
