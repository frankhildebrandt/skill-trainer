import type { Locale, Translate } from "../shared/i18n";
import { DEFAULT_LOCALE, defaultTranslate, translate } from "../shared/i18n";
import { LocalizedError } from "../shared/localized-error";
import type { ProviderConfig } from "../shared/provider";
import type { ActivityUpdate } from "../shared/run-log";
import type { SkillFile } from "../shared/types";
import { abortError } from "./abort";
import { completeInScratch, draftWorkspace, fieldsCheck, proposalCheck, type CompletionRequest } from "./completion";
import { extractProposal, type Proposal } from "./json";
import type { ProposeCall } from "./loop";
import { executeCompatibleAgent } from "./openai-runner";
import { buildOptimizerPrompt } from "./prompts";
import { retryOnce } from "./retry-once";
import { buildSkillFieldsPrompt, readSkillFields, type SkillFields } from "./skill-fields";
import { OPTIMIZER_TIMEOUT_MS } from "./timeouts";

/** Proposes skill edits through an OpenAI-compatible endpoint; drafts must read the project first. */
export async function proposeWithCompatible(
  input: ProposeCall & { provider: ProviderConfig; model: string; onActivity?: (update: ActivityUpdate) => void; translate?: Translate },
): Promise<Proposal> {
  const t = input.translate ?? defaultTranslate;
  const prompt = buildOptimizerPrompt(input);
  const inspectDir = draftWorkspace(input);
  const request: CompletionRequest = { model: input.model, prompt, signal: input.signal, onActivity: input.onActivity, t, check: proposalCheck(t), inspectDir };
  return extractProposal(await completeInScratch(request, (dir) => completeOnce(input.provider, dir, request)));
}

/** Reads the selected skill through an OpenAI-compatible endpoint, without tools, and returns localized form fields. */
export async function deriveFieldsWithCompatible(input: {
  provider: ProviderConfig;
  model: string;
  skill: string;
  files: SkillFile[];
  signal: AbortSignal;
  locale?: Locale;
  translate?: Translate;
}): Promise<SkillFields> {
  const t: Translate = input.translate ?? ((key, values) => translate(input.locale ?? DEFAULT_LOCALE, key, values));
  const prompt = buildSkillFieldsPrompt({ skill: input.skill, files: input.files, locale: input.locale });
  const request: CompletionRequest = { model: input.model, prompt, signal: input.signal, t, check: fieldsCheck(t) };
  return readSkillFields(await completeInScratch(request, (dir) => completeOnce(input.provider, dir, request)));
}

/**
 * Asks the endpoint for one JSON reply with read-only tools (or none), and once more when the
 * reply is unusable or a draft did not read the project.
 */
function completeOnce(provider: ProviderConfig, dir: string, request: CompletionRequest): Promise<string> {
  const { t, check } = request;
  const inspectDir = request.inspectDir?.trim();
  return retryOnce(async (previous) => {
    const result = await executeCompatibleAgent({
      provider, model: request.model, cwd: inspectDir || dir,
      prompt: replyPrompt(request.prompt, Boolean(inspectDir), Boolean(previous)),
      signal: request.signal, timeoutMs: OPTIMIZER_TIMEOUT_MS, onActivity: request.onActivity, readOnly: true, noTools: !inspectDir,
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
