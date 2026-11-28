import { query, type SDKMessage, type SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { version } from "../../package.json";
import type { AgentTrace, ExecuteRequest } from "./attempt";
import { claudeActivity } from "./claude-activity";
import { apiKeyGuard } from "./claude-auth";
import { claudeEnv } from "./claude-env";
import { claudeOptions } from "./claude-options";
import { settleResult } from "./claude-result";
import { claudeUsage } from "./claude-usage";
import { requireApiKey } from "./key-auth";
import { readProjectInstructions } from "./project-instructions";

/** One Claude session: a target run, or a completion with `readOnly` or `noTools`. */
export interface ClaudeRun extends ExecuteRequest {
  /** Variable that holds the Anthropic API key. */
  apiKeyEnv: string;
  readOnly?: boolean;
  noTools?: boolean;
}

/**
 * Runs Claude through the Agent SDK in `cwd` with the API key as the only credential. A user
 * cancellation or timeout gives a cancelled trace; a non-API-key login, a rejected key and other
 * session errors throw, while per-run limits throw a RunFailure. The usage of any result, error
 * results included, is reported before the result is settled.
 */
export async function executeClaudeAgent(input: ClaudeRun): Promise<AgentTrace> {
  const started = Date.now();
  const apiKey = requireApiKey(input.apiKeyEnv);
  const signal = AbortSignal.any([input.signal, AbortSignal.timeout(input.timeoutMs)]);
  const abortController = new AbortController();
  const stop = () => abortController.abort(signal.reason);
  signal.addEventListener("abort", stop, { once: true });
  const configDir = await fs.mkdtemp(path.join(os.tmpdir(), "skill-trainer-claude-"));
  const activity = claudeActivity(input.onActivity);
  const trace = (status: AgentTrace["status"], finalText: string): AgentTrace => ({
    status, finalText: finalText.slice(0, 4000), toolCalls: activity.toolCalls(), transcript: activity.transcript().slice(-8000), durationMs: Date.now() - started,
  });
  try {
    const env = claudeEnv({ apiKey, configDir, clientApp: `skill-trainer/${version}` });
    const session = query({ prompt: await promptFor(input), options: claudeOptions({ ...input, env, abortController }) });
    const result = await follow(session, activity);
    if (result) input.onUsage?.(claudeUsage(result));
    return trace("finished", settleResult(result, activity.apiError(), input.model) || activity.finalText());
  } catch (error) {
    if (signal.aborted) return trace("cancelled", "");
    throw error;
  } finally {
    signal.removeEventListener("abort", stop);
    abortController.abort();
    activity.end();
    await fs.rm(configDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/**
 * Reads the session until it ends, checking the credential source before any model output.
 * The SDK throws after an error result; that result is returned so it can be classified.
 */
async function follow(session: AsyncIterable<SDKMessage>, activity: ReturnType<typeof claudeActivity>): Promise<SDKResultMessage | undefined> {
  const guard = apiKeyGuard();
  let result: SDKResultMessage | undefined;
  try {
    for await (const message of session) {
      guard.check(message);
      activity.receive(message);
      if (message.type === "result") result = message;
    }
  } catch (error) {
    if (!result || result.subtype === "success" && !result.is_error) throw error;
  }
  return result;
}

/** The prompt, with CLAUDE.md in front for project runs since project settings stay off. */
async function promptFor(input: ClaudeRun): Promise<string> {
  const instructions = input.settingSources?.includes("project") ? await readProjectInstructions(input.cwd, "CLAUDE.md") : "";
  return `${instructions}${input.prompt}`;
}
