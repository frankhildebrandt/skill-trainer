import { describe, expect, it } from "vitest";
import { translate, type Locale } from "@shared/i18n";
import { formatCost, formatTokens, usageDetail, usageSummary } from "./usage-format";

const t = (locale: Locale) => (key: Parameters<typeof translate>[1], values?: Parameters<typeof translate>[2]) => translate(locale, key, values);

describe("formatTokens", () => {
  it("keeps small counts exact and shortens large ones", () => {
    expect(formatTokens(950, "en")).toBe("950");
    expect(formatTokens(12_345, "en")).toBe("12.3K");
    expect(formatTokens(1_250_000, "en")).toBe("1.3M");
  });
});

describe("formatCost", () => {
  it("shows cents for larger amounts and more digits for small ones", () => {
    expect(formatCost(12.345, "en")).toBe("$12.35");
    expect(formatCost(0.01234, "en")).toBe("$0.0123");
  });

  it("uses the UI language", () => {
    expect(formatCost(1.5, "de")).toMatch(/^1,50\s\$$/);
  });
});

describe("usageSummary", () => {
  it("shows tokens and the reported cost", () => {
    expect(usageSummary({ inputTokens: 10_000, cachedInputTokens: 0, outputTokens: 2_000, costUsd: 0.5 }, t("en"), "en")).toBe("12K tokens · $0.50");
  });

  it("shows only tokens when the provider reported no cost", () => {
    expect(usageSummary({ inputTokens: 900, cachedInputTokens: 0, outputTokens: 50 }, t("de"), "de")).toBe("950 Tokens");
  });
});

describe("usageDetail", () => {
  it("splits input, cache and output", () => {
    expect(usageDetail({ inputTokens: 1_000, cachedInputTokens: 800, outputTokens: 20 }, t("en"), "en")).toBe("1K input, 800 of them from cache · 20 output");
  });
});
