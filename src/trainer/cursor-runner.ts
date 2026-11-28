import { DEFAULT_LOCALE, defaultTranslate, translate, type Translate, type Locale } from "../shared/i18n";
import { LocalizedError, localizedMessage } from "../shared/localized-error";
import { Agent, JsonlLocalAgentStore, type SDKMessage, type TokenUsage as CursorTokenUsage } from "@cursor/sdk";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { AgentTrace, ExecuteRequest } from "./attempt";
import type { ActivityUpdate } from "../shared/run-log";
import type { SkillFile } from "../shared/types";
import { createActivitySink, describeSdkEvent, type ActivityEvent } from "./activity";
import { completeInScratch, draftWorkspace, fieldsCheck, isStall, proposalCheck, type CompletionRequest } from "./completion";
import { extractProposal, type Proposal } from "./json";
import type { ProposeCall } from "./loop";
import { buildOptimizerPrompt } from "./prompts";
import { abortError, isAbortError } from "./abort";
import { buildSkillFieldsPrompt, readSkillFields, type SkillFields } from "./skill-fields";
import { cursorUsage } from "./cursor-usage";
import type { TokenUsage } from "../shared/usage";

/** Runs the target model as a local Cursor agent in the attempt or check-author folder and reports the run's tokens. */
export async function executeAgent(input: ExecuteRequest): Promise<AgentTrace> {
  const started = Date.now();
  const agent = await Agent.create({
    model: { id: input.model },
    local: {
      cwd: input.cwd,
      settingSources: input.settingSources ?? ["project"],
      store: await agentStore(input.cwd),
      ...(input.fs ? { fs: input.fs } : {}),
    },
  });

  try {
    const run = await agent.send(input.prompt);
    const cancel = () => {
      if (run.supports("cancel")) void run.cancel();
    };
    if (input.signal.aborted) cancel();
    else input.signal.addEventListener("abort", cancel, { once: true });

    const notes: string[] = [];
    let toolCalls = 0;
    try {
      toolCalls = await followStream(run, notes, input.onActivity);
    } catch (err) {
      if (!isAbortError(err) && !input.signal.aborted) {
        notes.push(`stream: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const result = await run.wait();
    input.signal.removeEventListener("abort", cancel);
    forwardUsage(result.usage, input.onUsage);

    if (toolCalls === 0 && run.supports("conversation")) {
      try {
        const walked = walkConversation(await run.conversation());
        toolCalls = walked.tools;
        if (notes.length === 0) notes.push(walked.text);
      } catch {
        // The score still has the verify result when the transcript is unavailable.
      }
    }

    const status = result.status === "finished" || result.status === "cancelled" ? result.status : "error";
    return {
      status,
      finalText: clip(result.result ?? "", 4000),
      toolCalls,
      transcript: clip(notes.join("\n"), 8000),
      durationMs: result.durationMs ?? Date.now() - started,
      error: result.error?.message,
    };
  } finally {
    await agent[Symbol.asyncDispose]();
  }
}

/** Proposes skill edits with a Cursor agent; drafts may use read-only tools on the project. */
export async function proposeWithCursor(
  input: ProposeCall & { model: string; cwd: string; onActivity?: (update: ActivityUpdate) => void; onUsage?: (usage: TokenUsage) => void; translate?: Translate },
): Promise<Proposal> {
  const t: Translate = input.translate ?? defaultTranslate;
  const prompt = buildOptimizerPrompt(input);
  const inspectDir = draftWorkspace(input);
  const request: CompletionRequest = { model: input.model, prompt, signal: input.signal, onActivity: input.onActivity, onUsage: input.onUsage, t, check: proposalCheck(t), inspectDir };
  return extractProposal(await completeInScratch(request, (dir) => completeTextOnce(dir, input.cwd, request)));
}

/** Reads the selected skill with the chosen model and returns localized form fields. */
export async function deriveSkillFields(input: {
  model: string;
  skill: string;
  files: SkillFile[];
  signal: AbortSignal;
  locale?: Locale;
  translate?: Translate;
  onUsage?: (usage: TokenUsage) => void;
}): Promise<SkillFields> {
  const t: Translate = input.translate ?? ((key, values) => translate(input.locale ?? DEFAULT_LOCALE, key, values));
  const prompt = buildSkillFieldsPrompt({ skill: input.skill, files: input.files, locale: input.locale });
  const request: CompletionRequest = { model: input.model, prompt, signal: input.signal, onUsage: input.onUsage, t, check: fieldsCheck(t) };
  return readSkillFields(await completeInScratch(request, (dir) => completeTextOnce(dir, os.tmpdir(), request)));
}

const READ_TOOLS = ["read", "grep", "glob", "ls", "semSearch"] as const;

/**
 * Asks one Cursor agent for a JSON reply. A draft that answered without reading the project is
 * told to read it; an unusable reply is asked for once more.
 */
async function completeTextOnce(dir: string, storeCwd: string, request: CompletionRequest): Promise<string> {
  const { t, check } = request;
  const inspectDir = request.inspectDir?.trim();
  const agent = await Agent.create({
    model: { id: request.model },
    tools: inspectDir ? [...READ_TOOLS] : [],
    local: { cwd: inspectDir || dir, settingSources: [], store: await agentStore(path.join(storeCwd, "hold")) },
  });
  try {
    const closing = inspectDir
      ? "Read the repository before you answer. Then reply with the JSON object only."
      : "Reply with the JSON object only.";
    const first = await sendOnce(agent, `${request.prompt}\n\n${closing}`, request);
    if (inspectDir && !first.sawTool) {
      request.onActivity?.({ op: "note", text: t("runner.retryProposal", { reason: t("runner.unreadCodebase") }) });
      const reread = await sendOnce(
        agent,
        "You have not read the repository. Read it with the file tools now. Then reply with the JSON object only.",
        request,
      );
      if (!reread.sawTool) throw new LocalizedError("runner.unreadCodebase");
      return reread.text;
    }
    if (check.accept(first.text)) return first.text;
    request.onActivity?.({ op: "note", text: t("runner.retryProposal", { reason: check.problem(first.text) }) });
    return (await sendOnce(
      agent,
      "Your previous reply was not one JSON object. Reply with that JSON object only. Do not restate the analysis.",
      request,
    )).text;
  } finally {
    await agent[Symbol.asyncDispose]();
  }
}

type SdkAgent = { send: (message: string) => Promise<{ stream: () => AsyncIterable<SDKMessage>; supports: (feature: "cancel") => boolean; cancel: () => Promise<void> | void; wait: () => Promise<{ status: string; result?: string; error?: { message?: string }; usage?: CursorTokenUsage }> }> };

/**
 * Sends one message and follows the stream. As soon as the streamed text is an acceptable
 * reply (after a read, when the project must be inspected), the turn is cancelled and that
 * text returned; otherwise the run's final result is used. The run's tokens are reported either way.
 */
async function sendOnce(agent: SdkAgent, prompt: string, request: CompletionRequest): Promise<{ text: string; sawTool: boolean }> {
  const { signal, onActivity, t, check } = request;
  const run = await agent.send(prompt);
  const cancel = () => {
    if (run.supports("cancel")) void run.cancel();
  };
  if (signal.aborted) cancel();
  else signal.addEventListener("abort", cancel, { once: true });
  let assistant = "";
  let proposal: string | null = null;
  let sawTool = false;
  const watch = (update: ActivityUpdate) => {
    onActivity?.(update);
    if (update.op === "tool" && update.status !== "running") sawTool = true;
    if (update.op === "append" && update.kind === "text") assistant += update.text;
    if (proposal || (update.op !== "append" && update.op !== "tool")) return;
    if (update.op === "append" && update.kind !== "text") return;
    if (!check.accept(assistant)) return;
    if (request.inspectDir && !sawTool) return;
    proposal = assistant;
    onActivity?.({ op: "note", text: t("runner.proposalComplete") });
    if (!signal.aborted) cancel();
  };
  try {
    await followStream(run, [], watch);
  } catch (err) {
    if (!proposal) noteStreamError(err, request);
  }
  const result = await run.wait();
  signal.removeEventListener("abort", cancel);
  forwardUsage(result.usage, request.onUsage);
  if (proposal) return { text: proposal, sawTool };
  if (result.status === "cancelled") throw abortError(check.abortKey);
  if (result.status === "error") {
    throw result.error?.message ? new Error(result.error.message) : new LocalizedError(check.failureKey);
  }
  return { text: result.result ?? assistant, sawTool };
}

/** Passes a run's tokens on, when the SDK reported any. */
function forwardUsage(usage: CursorTokenUsage | undefined, onUsage?: (usage: TokenUsage) => void): void {
  const tokens = cursorUsage(usage);
  if (tokens) onUsage?.(tokens);
}

/** Rethrows cancellations and stalls; any other stream error becomes a note, since the run result still follows. */
function noteStreamError(err: unknown, request: CompletionRequest): void {
  if (isAbortError(err) || request.signal.aborted || isStall(err)) throw err;
  request.onActivity?.({ op: "note", text: localizedMessage(err, request.t) });
}

async function followStream(
  run: { stream: () => AsyncIterable<SDKMessage> },
  notes: string[],
  onActivity?: (update: ActivityUpdate) => void,
): Promise<number> {
  let toolCalls = 0;
  const sink = createActivitySink((update) => {
    onActivity?.(update);
    if (notes.length >= 80) return;
    if (update.op === "tool" && update.status === "running") notes.push(clip(`${update.name} ${update.detail}`.trim(), 500));
    if (update.op === "note") notes.push(clip(update.text, 500));
  });
  try {
    for await (const event of run.stream()) {
      const described = describeSdkEvent(toActivityEvent(event));
      if (!described) continue;
      if (described.kind === "thinking") sink.thinking(described.text);
      else if (described.kind === "text") sink.text(described.text);
      else if (described.kind === "tool") {
        if (described.status !== "running") toolCalls += 1;
        sink.tool({
          callId: described.callId,
          name: described.name,
          status: described.status,
          detail: described.detail,
          output: described.output,
        });
      }
    }
  } finally {
    sink.end();
  }
  return toolCalls;
}

function toActivityEvent(event: SDKMessage): ActivityEvent {
  if (event.type === "thinking") return { type: "thinking", text: event.text };
  if (event.type === "assistant") {
    return {
      type: "assistant",
      message: {
        content: event.message.content.map((block) =>
          block.type === "text" ? { type: "text", text: block.text } : { type: block.type },
        ),
      },
    };
  }
  if (event.type === "tool_call") {
    const callId = "call_id" in event && typeof event.call_id === "string" ? event.call_id : event.name;
    return {
      type: "tool_call",
      name: event.name,
      status: event.status,
      callId,
      args: event.args,
      result: "result" in event ? event.result : undefined,
    };
  }
  return { type: event.type };
}

async function agentStore(cwd: string): Promise<JsonlLocalAgentStore> {
  const root = path.join(cwd, "..", "agent-store");
  await fs.mkdir(root, { recursive: true });
  return new JsonlLocalAgentStore(root);
}

function walkConversation(value: unknown): { tools: number; text: string } {
  const acc = { tools: 0, parts: [] as string[] };
  visit(value, acc, 0);
  return { tools: acc.tools, text: clip(acc.parts.join("\n"), 8000) };
}

function visit(value: unknown, acc: { tools: number; parts: string[] }, depth: number): void {
  if (depth > 8 || acc.parts.join("").length > 8000) return;
  if (typeof value === "string") {
    if (value.trim()) acc.parts.push(value.slice(0, 500));
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) visit(item, acc, depth + 1);
    return;
  }
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  const type = typeof record.type === "string" ? record.type : "";
  if (type.includes("tool") || type === "shell") {
    acc.tools += 1;
    if (typeof record.name === "string") acc.parts.push(`tool ${record.name}`);
  }
  for (const key of ["text", "result", "message", "steps", "content", "turn", "command"]) {
    if (key in record) visit(record[key], acc, depth + 1);
  }
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}
