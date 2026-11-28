import { describe, expect, it } from "vitest";
import { presetConnection } from "@shared/connection";
import { formFromSettings, DEFAULT_SETTINGS } from "@shared/settings";
import type { FormState } from "@shared/types";
import { assignConnection, deriveRole, followsTarget, moveRoles, rolesOn, titleBarConnections, withDefaultModel } from "./role-form";

const base = formFromSettings(DEFAULT_SETTINGS);

function form(target: [string, string], optimizer: [string, string], patch: Partial<FormState> = {}): FormState {
  return { ...base, target: { connectionId: target[0], model: target[1] }, optimizer: { connectionId: optimizer[0], model: optimizer[1] }, ...patch };
}

describe("followsTarget", () => {
  it("is true while the optimizer uses the target model's connection", () => {
    expect(followsTarget(form(["cursor", "a"], ["cursor", "b"]))).toBe(true);
    expect(followsTarget(form(["openrouter", "a"], ["codex", "b"]))).toBe(false);
  });
});

describe("assignConnection", () => {
  it("moves a following optimizer along with the target model", () => {
    const next = assignConnection(form(["cursor", "a"], ["cursor", "b"]), "target", "openrouter", "");
    expect(next.target).toEqual({ connectionId: "openrouter", model: "" });
    expect(next.optimizer).toEqual({ connectionId: "openrouter", model: "" });
  });

  it("keeps an optimizer with its own connection when the target model moves", () => {
    const next = assignConnection(form(["cursor", "a"], ["codex", "b"]), "target", "openrouter", "");
    expect(next.optimizer).toEqual({ connectionId: "codex", model: "b" });
  });

  it("moves only the optimizer when it gets its own connection", () => {
    const next = assignConnection(form(["openrouter", "qwen"], ["openrouter", "qwen"]), "optimizer", "codex", "gpt-5");
    expect(next.target).toEqual({ connectionId: "openrouter", model: "qwen" });
    expect(next.optimizer).toEqual({ connectionId: "codex", model: "gpt-5" });
  });
});

describe("withDefaultModel", () => {
  it("fills an empty model of a role on that connection", () => {
    const next = withDefaultModel(form(["cursor", ""], ["codex", ""]), "optimizer", "codex", "gpt-5");
    expect(next.optimizer.model).toBe("gpt-5");
    expect(next.target.model).toBe("");
  });

  it("keeps chosen models and roles on other connections unchanged", () => {
    const chosen = form(["cursor", "a"], ["codex", "b"]);
    expect(withDefaultModel(chosen, "target", "cursor", "c")).toBe(chosen);
    expect(withDefaultModel(form(["cursor", ""], ["codex", ""]), "target", "codex", "c").target.model).toBe("");
  });
});

describe("deriveRole", () => {
  it("analyzes with the target model when the tab fine-tunes, else with the optimizer", () => {
    expect(deriveRole(form(["a", "x"], ["b", "y"]))).toBe("target");
    expect(deriveRole(form(["a", "x"], ["b", "y"], { workflow: "pretrain", trainAfterDraft: false }))).toBe("optimizer");
    expect(deriveRole(form(["a", "x"], ["b", "y"], { workflow: "pretrain", trainAfterDraft: true }))).toBe("target");
  });
});

describe("titleBarConnections", () => {
  const openrouter = presetConnection("openrouter");
  const codex = presetConnection("codex");

  it("shows one provider without a role while both roles use the same kind", () => {
    expect(titleBarConnections(openrouter, { ...openrouter, id: "openrouter-2" }, true)).toEqual([{ connection: openrouter }]);
  });

  it("shows both providers with their roles when they differ", () => {
    expect(titleBarConnections(openrouter, codex, true)).toEqual([
      { role: "target", connection: openrouter },
      { role: "optimizer", connection: codex },
    ]);
  });

  it("shows only the optimizer while the tab writes a draft without fine-tuning", () => {
    expect(titleBarConnections(openrouter, codex, false)).toEqual([{ connection: codex }]);
  });
});

describe("rolesOn", () => {
  it("names the roles that use a connection", () => {
    expect(rolesOn(form(["ollama", "a"], ["ollama", "b"]), "ollama")).toEqual(["target", "optimizer"]);
    expect(rolesOn(form(["ollama", "a"], ["codex", "b"]), "codex")).toEqual(["optimizer"]);
    expect(rolesOn(form(["ollama", "a"], ["codex", "b"]), "cursor")).toEqual([]);
  });
});

describe("moveRoles", () => {
  it("moves every role on a removed connection to its replacement and keeps the models on the same kind", () => {
    const next = moveRoles(form(["ollama", "a"], ["ollama", "b"]), { from: "ollama", to: "ollama-2", keepModel: true });
    expect(next.target).toEqual({ connectionId: "ollama-2", model: "a" });
    expect(next.optimizer).toEqual({ connectionId: "ollama-2", model: "b" });
  });

  it("clears the models when the replacement is another kind", () => {
    const next = moveRoles(form(["ollama", "a"], ["codex", "b"]), { from: "ollama", to: "cursor", keepModel: false });
    expect(next.target).toEqual({ connectionId: "cursor", model: "" });
    expect(next.optimizer).toEqual({ connectionId: "codex", model: "b" });
  });

  it("returns the same form when no role uses the connection", () => {
    const untouched = form(["cursor", "a"], ["codex", "b"]);
    expect(moveRoles(untouched, { from: "ollama", to: "cursor", keepModel: false })).toBe(untouched);
  });
});
