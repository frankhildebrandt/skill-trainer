import os from "node:os";
import type { ActivityUpdate } from "../shared/run-log";
import type { Locale, Translate } from "../shared/i18n";
import { defaultTranslate } from "../shared/i18n";
import { LocalizedError } from "../shared/localized-error";
import type { SkillFile } from "../shared/types";
import type { TokenUsage } from "../shared/usage";
import type { AgentTrace, ExecuteRequest } from "./attempt";
import { extractProposal, proposalProblem, type Proposal } from "./json";
import type { ProposeCall } from "./loop";
import { buildOptimizerPrompt } from "./prompts";
import { rootedFs } from "./rooted-fs";
import { abortError, isAbortError } from "./abort";
import { buildSkillFieldsPrompt, readSkillFields, type SkillFields } from "./skill-fields";
import { runCodexTurn } from "./codex-turn";
import { retryOnce } from "./retry-once";
import { OPTIMIZER_TIMEOUT_MS } from "./timeouts";
import { EDIT_OPS, FILE_EDIT_OPS } from "../shared/edit-ops";
import { isDraftWorkflow } from "../shared/workflow";

/** Executes a target model against its isolated attempt directory. */
export async function executeWithCodex(input: ExecuteRequest): Promise<AgentTrace> {
  const started = Date.now();
  try {
    const trace = await runCodexTurn(input);
    return { ...trace, finalText: trace.finalText.slice(0, 4000) };
  } catch (error) {
    if (!isAbortError(error) && !input.signal.aborted) throw error;
    return { status: "cancelled", finalText: "", toolCalls: 0, transcript: "", durationMs: Date.now() - started };
  }
}

/** Proposes skill edits, with read-only project tools for create and pretrain workflows. */
export async function proposeWithCodex(
  input: ProposeCall & { model: string; cwd: string; onActivity?: (update: ActivityUpdate) => void; onUsage?: (usage: TokenUsage) => void; translate?: Translate },
): Promise<Proposal> {
  const t: Translate = input.translate ?? defaultTranslate;
  const drafting = isDraftWorkflow(input.kind);
  if (drafting && !input.workspacePath?.trim()) throw new LocalizedError("trainer.chooseProject");
  const cwd = drafting ? input.workspacePath! : input.cwd;
  const prompt = buildOptimizerPrompt(input);
  const unread = t("runner.unreadCodebase");
  const text = await retryOnce(async (previous) => {
    const trace = await runCodexTurn({
      cwd, model: input.model, signal: input.signal, timeoutMs: OPTIMIZER_TIMEOUT_MS,
      prompt: previous ? `${prompt}\n\n${previous.problem === unread ? READ_AGAIN : JSON_AGAIN}` : prompt,
      onActivity: input.onActivity, onUsage: input.onUsage, settingSources: [], readOnly: true,
      ...(drafting ? { fs: rootedFs(cwd) } : {}), outputSchema: proposalSchema,
    });
    assertFinished(trace);
    if (drafting && !trace.sawRead) {
      if (previous) throw new LocalizedError("runner.unreadCodebase");
      return { text: trace.finalText, problem: unread };
    }
    return { text: trace.finalText, problem: proposalProblem(trace.finalText, t) };
  }, (reason) => input.onActivity?.({ op: "note", text: t("runner.retryProposal", { reason }) }));
  return extractProposal(text);
}

const READ_AGAIN = "Read at least one repository file before returning your JSON proposal.";
const JSON_AGAIN = "Your previous reply was not a valid JSON proposal. Reply with that JSON object only.";

/** Derives localized form fields without any project or filesystem tools. */
export async function deriveFieldsWithCodex(input: {
  model: string;
  skill: string;
  files: SkillFile[];
  signal: AbortSignal;
  locale?: Locale;
  translate?: Translate;
  onUsage?: (usage: TokenUsage) => void;
}): Promise<SkillFields> {
  const trace = await runCodexTurn({
    model: input.model, cwd: os.tmpdir(), signal: input.signal, timeoutMs: 5 * 60_000, onUsage: input.onUsage,
    prompt: buildSkillFieldsPrompt(input), readOnly: true, settingSources: [],
    outputSchema: object({ goal: { type: "string" }, task: { type: "string" } }),
  });
  assertFinished(trace);
  return readSkillFields(trace.finalText);
}

function assertFinished(trace: AgentTrace): void {
  if (trace.status === "cancelled") throw abortError("runner.cancelled");
  if (trace.status !== "finished") {
    if (trace.error) throw new Error(trace.error);
    throw new LocalizedError("runner.failed");
  }
}

function object(properties: Record<string, unknown>): Record<string, unknown> {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

const proposalSchema = object({
  reasoning: { type: "string" },
  edits: { type: "array", items: object({
    op: { type: "string", enum: [...EDIT_OPS] },
    content: { type: "string" }, target: { type: "string" }, why: { type: "string" },
  }) },
  files: { type: "array", items: object({
    op: { type: "string", enum: [...FILE_EDIT_OPS] },
    path: { type: "string" }, content: { type: "string" }, target: { type: "string" },
    why: { type: "string" }, executable: { type: ["boolean", "null"] },
  }) },
  slow: { type: "string" },
});
