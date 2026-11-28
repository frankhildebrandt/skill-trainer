import { describe, expect, it } from "vitest";
import { isDraftWorkflow, isSkillWorkflow, SKILL_WORKFLOWS } from "./workflow";
import { EDIT_OPS, FILE_EDIT_OPS, isEditOp, isFileEditOp } from "./edit-ops";
import { isKnownProvider } from "./provider";

describe("workflow and operation unions", () => {
  it("recognizes exactly the declared workflows and the two draft workflows", () => {
    for (const workflow of SKILL_WORKFLOWS) expect(isSkillWorkflow(workflow)).toBe(true);
    for (const value of ["", "Train", null, undefined, 1]) expect(isSkillWorkflow(value)).toBe(false);
    expect(SKILL_WORKFLOWS.filter((workflow) => isDraftWorkflow(workflow))).toEqual(["pretrain", "create"]);
    expect(isDraftWorkflow("step")).toBe(false);
    expect(isDraftWorkflow(undefined)).toBe(false);
  });

  it("narrows edit and file operations from parsed JSON", () => {
    for (const op of EDIT_OPS) expect(isEditOp(op)).toBe(true);
    for (const op of FILE_EDIT_OPS) expect(isFileEditOp(op)).toBe(true);
    expect(isEditOp("write")).toBe(false);
    expect(isFileEditOp("append")).toBe(false);
  });

  it("accepts an absent provider and known kinds as strings or configurations", () => {
    expect(isKnownProvider(undefined)).toBe(true);
    expect(isKnownProvider("codex")).toBe(true);
    expect(isKnownProvider({ kind: "ollama", baseUrl: "http://localhost:11434/v1" })).toBe(true);
    for (const value of [null, "unknown", { kind: "unknown" }, {}, 3]) expect(isKnownProvider(value)).toBe(false);
  });
});
