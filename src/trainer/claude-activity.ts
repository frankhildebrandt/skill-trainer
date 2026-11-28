import type { SDKAssistantMessageError, SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import type { ActivityUpdate } from "../shared/run-log";
import { toolDetail, toolOutput } from "../shared/run-log";
import { createActivitySink } from "./activity";

type Block = { type?: string; text?: string; thinking?: string; id?: string; name?: string; input?: unknown; tool_use_id?: string; content?: unknown; is_error?: boolean };

const MAX_NOTES = 80;

/**
 * Follows a Claude session stream: text and thinking become activity, every `tool_use` block
 * counts as one tool call (the gate's tie-break), and each `tool_result` completes its call.
 */
export function claudeActivity(onActivity?: (update: ActivityUpdate) => void) {
  const notes: string[] = [];
  const calls = new Map<string, { name: string; detail: string }>();
  let finalText = "";
  let apiError: SDKAssistantMessageError | undefined;
  const sink = createActivitySink((update) => {
    onActivity?.(update);
    if (notes.length >= MAX_NOTES) return;
    if (update.op === "tool" && update.status === "running") notes.push(`${update.name} ${update.detail}`.slice(0, 500));
    if (update.op === "note") notes.push(update.text.slice(0, 500));
  });

  function assistantBlock(block: Block): void {
    if (block.type === "text" && block.text) {
      sink.text(block.text);
      finalText = block.text;
    } else if (block.type === "thinking" && block.thinking) {
      sink.thinking(block.thinking);
    } else if (block.type === "tool_use" && block.id) {
      const call = { name: block.name ?? "tool", detail: toolDetail(block.input) };
      calls.set(block.id, call);
      sink.tool({ callId: block.id, ...call, status: "running", output: "" });
    }
  }

  function resultBlock(block: Block): void {
    if (block.type !== "tool_result" || !block.tool_use_id) return;
    const call = calls.get(block.tool_use_id) ?? { name: "tool", detail: "" };
    sink.tool({ callId: block.tool_use_id, ...call, status: block.is_error ? "error" : "completed", output: resultText(block.content).slice(0, 4000) });
  }

  return {
    receive(message: SDKMessage): void {
      if (message.type === "assistant") {
        apiError = message.error ?? apiError;
        for (const block of message.message.content as Block[]) assistantBlock(block);
      } else if (message.type === "user" && Array.isArray(message.message.content)) {
        for (const block of message.message.content as Block[]) resultBlock(block);
      }
    },
    toolCalls: () => calls.size,
    finalText: () => finalText,
    transcript: () => notes.join("\n"),
    apiError: () => apiError,
    end: () => sink.end(),
  };
}

/** The text of a tool result, which is a string or a list of content blocks. */
function resultText(content: unknown): string {
  if (!Array.isArray(content)) return toolOutput(content);
  return content.map((part: Block) => (part.type === "text" ? part.text ?? "" : `[${part.type ?? "content"}]`)).join("\n");
}
