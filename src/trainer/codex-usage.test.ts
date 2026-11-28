import { describe, expect, it } from "vitest";
import { codexUsage } from "./codex-usage";

describe("codexUsage", () => {
  it("reads the thread total", () => {
    const total = { totalTokens: 130, inputTokens: 100, cachedInputTokens: 60, cacheWriteInputTokens: 0, outputTokens: 30, reasoningOutputTokens: 12 };
    expect(codexUsage({ tokenUsage: { total, last: total, modelContextWindow: 200_000 } })).toEqual({ inputTokens: 100, cachedInputTokens: 60, outputTokens: 30 });
  });

  it("ignores notifications without usable totals", () => {
    expect(codexUsage(undefined)).toBeUndefined();
    expect(codexUsage({ tokenUsage: { total: { inputTokens: "1", outputTokens: 2 } } })).toBeUndefined();
  });
});
