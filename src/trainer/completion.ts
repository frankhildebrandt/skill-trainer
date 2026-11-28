import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Translate, TranslationKey } from "../shared/i18n";
import { LocalizedError, localizedMessage } from "../shared/localized-error";
import type { ActivityUpdate } from "../shared/run-log";
import type { TokenUsage } from "../shared/usage";
import { isDraftWorkflow } from "../shared/workflow";
import { isAbortError } from "./abort";
import { proposalProblem } from "./json";
import type { ProposeCall } from "./loop";
import { hasSkillFields, readSkillFields } from "./skill-fields";

/** How a structured model reply is judged, and how a failed call is reported. */
export interface ReplyCheck {
  accept: (text: string) => boolean;
  /** Localized reason why a reply is unusable, used for the one retry. */
  problem: (text: string) => string;
  abortKey: TranslationKey;
  failureKey: TranslationKey;
}

/** One structured completion that a provider runner answers with plain text. */
export interface CompletionRequest {
  model: string;
  prompt: string;
  signal: AbortSignal;
  onActivity?: (update: ActivityUpdate) => void;
  /** Called with the tokens of each model call, retries included. */
  onUsage?: (usage: TokenUsage) => void;
  t: Translate;
  check: ReplyCheck;
  /** Project the model must read with read-only file tools before it answers. */
  inspectDir?: string;
}

/** Accepts optimizer proposals. */
export function proposalCheck(t: Translate): ReplyCheck {
  return {
    accept: isProposal,
    problem: (text) => proposalProblem(text, t) ?? t("runner.noUsableProposal"),
    abortKey: "runner.cancelled",
    failureKey: "runner.failed",
  };
}

/** Accepts the goal and task fields of a skill analysis. */
export function fieldsCheck(t: Translate): ReplyCheck {
  return {
    accept: hasSkillFields,
    problem: (text) => skillFieldsProblem(text, t),
    abortKey: "runner.analysisCancelled",
    failureKey: "runner.analysisFailed",
  };
}

/**
 * Returns the project a create or pretrain proposal must read first, or undefined for
 * fine-tuning proposals. A draft without a project is refused.
 */
export function draftWorkspace(input: Pick<ProposeCall, "kind" | "workspacePath">): string | undefined {
  if (!isDraftWorkflow(input.kind)) return undefined;
  if (!input.workspacePath?.trim()) throw new LocalizedError("trainer.chooseProject");
  return input.workspacePath;
}

/**
 * Runs one completion in a fresh scratch folder that is removed afterwards. A stalled
 * connection is retried once with a note; every other failure propagates.
 */
export async function completeInScratch(
  request: Pick<CompletionRequest, "signal" | "onActivity" | "t">,
  complete: (dir: string) => Promise<string>,
): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "skill-trainer-opt-"));
  await fs.mkdir(dir, { recursive: true });
  try {
    let last: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        return await complete(dir);
      } catch (err) {
        last = err;
        if (attempt === 1 || request.signal.aborted || isAbortError(err) || !isStall(err)) throw err;
        request.onActivity?.({ op: "note", text: request.t("runner.retryConnection") });
      }
    }
    throw last;
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

/** True for a dropped or stalled model connection, which is worth one more try. */
export function isStall(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return /stall/i.test(message);
}

/** Localized reason why a reply holds no usable goal and task. */
function skillFieldsProblem(text: string, t: Translate): string {
  try {
    readSkillFields(text);
    return t("runner.noFields");
  } catch (err) {
    return err instanceof Error ? localizedMessage(err, t) : t("runner.invalidFields");
  }
}

/** True when the text contains a proposal-shaped JSON object. */
function isProposal(text: string): boolean {
  return proposalProblem(text, (key) => key) === null;
}
