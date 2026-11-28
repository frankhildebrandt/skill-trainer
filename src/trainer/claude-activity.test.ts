import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { describe, expect, it } from "vitest";
import type { ActivityUpdate } from "../shared/run-log";
import { claudeActivity } from "./claude-activity";

const assistant = (content: unknown[]) => ({ type: "assistant", parent_tool_use_id: null, message: { content } }) as unknown as SDKMessage;
const toolResults = (content: unknown[]) => ({ type: "user", parent_tool_use_id: null, message: { role: "user", content } }) as unknown as SDKMessage;

function follow(messages: SDKMessage[]) {
  const updates: ActivityUpdate[] = [];
  const activity = claudeActivity((update) => updates.push(update));
  for (const message of messages) activity.receive(message);
  activity.end();
  return { activity, updates };
}

describe("claudeActivity", () => {
  it("streams thinking and text and keeps the last text as the final answer", () => {
    const { activity, updates } = follow([
      assistant([{ type: "thinking", thinking: "Plan first." }]),
      assistant([{ type: "text", text: "Looking around." }]),
      assistant([{ type: "text", text: "Done: tests pass." }]),
    ]);
    expect(updates).toContainEqual({ op: "append", kind: "thinking", text: "Plan first." });
    expect(updates).toContainEqual({ op: "append", kind: "text", text: "Looking around.Done: tests pass." });
    expect(activity.finalText()).toBe("Done: tests pass.");
  });

  it("counts every tool_use block and pairs results with their calls", () => {
    const { activity, updates } = follow([
      assistant([
        { type: "tool_use", id: "t1", name: "Bash", input: { command: "npm test" } },
        { type: "tool_use", id: "t2", name: "mcp__skill_trainer__read_file", input: { path: "src/a.ts" } },
      ]),
      toolResults([
        { type: "tool_result", tool_use_id: "t1", content: "1 passed", is_error: false },
        { type: "tool_result", tool_use_id: "t2", content: [{ type: "text", text: "Path outside workspace" }], is_error: true },
      ]),
    ]);
    expect(activity.toolCalls()).toBe(2);
    expect(updates).toContainEqual({ op: "tool", callId: "t1", name: "Bash", status: "running", detail: "npm test", output: "" });
    expect(updates).toContainEqual({ op: "tool", callId: "t1", name: "Bash", status: "completed", detail: "npm test", output: "1 passed" });
    expect(updates).toContainEqual(expect.objectContaining({ callId: "t2", status: "error", detail: "src/a.ts", output: "Path outside workspace" }));
    expect(activity.transcript()).toContain("Bash npm test");
  });

  it("reports the API error an assistant message carries", () => {
    const { activity } = follow([{ ...assistant([{ type: "text", text: "Invalid API key" }]), error: "authentication_failed" } as SDKMessage]);
    expect(activity.apiError()).toBe("authentication_failed");
  });

  it("ignores system, plain user and result messages", () => {
    const { activity, updates } = follow([
      { type: "system", subtype: "init" } as unknown as SDKMessage,
      toolResults([{ type: "text", text: "the prompt" }]),
      { type: "result", subtype: "success", result: "x" } as unknown as SDKMessage,
    ]);
    expect(updates).toEqual([]);
    expect(activity.toolCalls()).toBe(0);
  });
});
