import { isTokenCount, type TokenUsage } from "../shared/usage";

/** The parts of the app server's `TokenUsageBreakdown` that Skill Trainer reads. */
interface CodexTokenBreakdown {
  inputTokens?: unknown;
  cachedInputTokens?: unknown;
  outputTokens?: unknown;
}

/**
 * The thread's cumulative usage from a `thread/tokenUsage/updated` notification, or undefined
 * when it carries none. Codex runs on a ChatGPT subscription, so there is never a cost.
 */
export function codexUsage(params: unknown): TokenUsage | undefined {
  const total = (params as { tokenUsage?: { total?: CodexTokenBreakdown } } | undefined)?.tokenUsage?.total;
  if (!total || !isTokenCount(total.inputTokens) || !isTokenCount(total.outputTokens)) return undefined;
  return {
    inputTokens: total.inputTokens,
    cachedInputTokens: isTokenCount(total.cachedInputTokens) ? total.cachedInputTokens : 0,
    outputTokens: total.outputTokens,
  };
}
