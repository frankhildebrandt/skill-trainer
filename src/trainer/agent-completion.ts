import type { Locale, Translate } from "../shared/i18n";
import { DEFAULT_LOCALE, defaultTranslate, translate } from "../shared/i18n";
import { LocalizedError } from "../shared/localized-error";
import type { ActivityUpdate } from "../shared/run-log";
import type { SkillFile } from "../shared/types";
import type { TokenUsage } from "../shared/usage";
import { abortError } from "./abort";
import type { AgentTrace, ExecuteRequest } from "./attempt";
import { completeInScratch, draftWorkspace, fieldsCheck, proposalCheck, type CompletionRequest } from "./completion";
import { extractProposal, type Proposal } from "./json";
import type { ProposeCall } from "./loop";
import { buildOptimizerPrompt } from "./prompts";
import { retryOnce } from "./retry-once";
import { buildSkillFieldsPrompt, readSkillFields, type SkillFields } from "./skill-fields";
import { OPTIMIZER_TIMEOUT_MS } from "./timeouts";

/**
 * One run of a provider's agent loop for a structured reply: `readOnly` allows only reading
 * tools, `noTools` allows none at all.
 */
export type CompletionAgent = (input: ExecuteRequest & { readOnly?: boolean; noTools?: boolean }) => Promise<AgentTrace>;

/** Proposes skill edits with the agent; drafts must read the project with read-only tools first. */
export async function proposeWithAgent(
  agent: CompletionAgent,
  input: ProposeCall & { model: string; onActivity?: (update: ActivityUpdate) => void; onUsage?: (usage: TokenUsage) => void; translate?: Translate },
): Promise<Proposal> {
  const t = input.translate ?? defaultTranslate;
  const prompt = buildOptimizerPrompt(input);
  const inspectDir = draftWorkspace(input);
  const request: CompletionRequest = { model: input.model, prompt, signal: input.signal, onActivity: input.onActivity, onUsage: input.onUsage, t, check: proposalCheck(t), inspectDir };
  return extractProposal(await completeInScratch(request, (dir) => completeOnce(agent, dir, request)));
}

/** Reads the selected skill with the agent, without tools, and returns localized form fields. */
export async function deriveFieldsWithAgent(agent: CompletionAgent, input: {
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
  return readSkillFields(await completeInScratch(request, (dir) => completeOnce(agent, dir, request)));
}

/**
 * Asks the agent for one JSON reply with read-only tools (or none), and once more when the
 * reply is unusable or a draft did not read the project.
 */
function completeOnce(agent: CompletionAgent, dir: string, request: CompletionRequest): Promise<string> {
  const { t, check } = request;
  const inspectDir = request.inspectDir?.trim();
  return retryOnce(async (previous) => {
    const result = await agent({
      model: request.model, cwd: inspectDir || dir,
      prompt: replyPrompt(request.prompt, Boolean(inspectDir), Boolean(previous)),
      signal: request.signal, timeoutMs: OPTIMIZER_TIMEOUT_MS, onActivity: request.onActivity, onUsage: request.onUsage,
      readOnly: true, noTools: !inspectDir,
    });
    if (result.status === "cancelled") throw abortError(check.abortKey);
    if (inspectDir && result.toolCalls === 0) {
      if (previous) throw new LocalizedError("runner.unreadCodebase");
      return { text: result.finalText, problem: t("runner.unreadCodebase") };
    }
    return { text: result.finalText, problem: check.accept(result.finalText) ? null : check.problem(result.finalText) };
  }, (reason) => request.onActivity?.({ op: "note", text: t("runner.retryProposal", { reason }) }));
}

/** The prompt with the JSON-only closing, the read instruction for drafts and the retry reminder. */
function replyPrompt(prompt: string, inspect: boolean, retry: boolean): string {
  const read = inspect ? "Read the repository with file tools before answering. " : "";
  const again = retry ? " Ensure the JSON is complete and matches the requested schema." : "";
  return `${prompt}\n\n${read}Reply with the JSON object only.${again}`;
}
