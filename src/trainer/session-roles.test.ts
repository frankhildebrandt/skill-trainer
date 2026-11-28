import { describe, expect, it } from "vitest";
import { presetConnection } from "../shared/connection";
import { sessionRoles } from "./session-roles";

const target = { connection: { ...presetConnection("ollama"), name: "Ollama Laptop" }, model: "gemma3:27b" };
const optimizer = { connection: presetConnection("anthropic"), model: "claude-opus-5-5" };

describe("sessionRoles", () => {
  it("names the connection and model of both roles when the session fine-tunes", () => {
    expect(sessionRoles({ target, optimizer, trainAfterDraft: true })).toEqual({
      target: { provider: "Ollama Laptop", model: "gemma3:27b" },
      optimizer: { provider: "Anthropic Claude", model: "claude-opus-5-5" },
    });
  });

  it("leaves out the target model when only a draft is written", () => {
    expect(sessionRoles({ target, optimizer, trainAfterDraft: false })).toEqual({ optimizer: { provider: "Anthropic Claude", model: "claude-opus-5-5" } });
  });
});
