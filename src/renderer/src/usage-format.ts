import type { Locale, Translate } from "@shared/i18n";
import { totalTokens, type TokenUsage } from "@shared/usage";

/** A token count, exact below a thousand and shortened above, in the UI language. */
export function formatTokens(count: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(count);
}

/** A reported USD amount; amounts below one dollar keep up to four digits so small runs do not show as zero. */
export function formatCost(usd: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: usd < 1 ? 4 : 2,
  }).format(usd);
}

/** "12K tokens · $0.50", or only the tokens when the provider reported no cost. */
export function usageSummary(usage: TokenUsage, t: Translate, locale: Locale): string {
  const tokens = t("usage.tokens", { tokens: formatTokens(totalTokens(usage), locale) });
  return usage.costUsd === undefined ? tokens : `${tokens} · ${formatCost(usage.costUsd, locale)}`;
}

/** Input with its cached part and output, for tooltips and the report. */
export function usageDetail(usage: TokenUsage, t: Translate, locale: Locale): string {
  return t("usage.detail", {
    input: formatTokens(usage.inputTokens, locale),
    cached: formatTokens(usage.cachedInputTokens, locale),
    output: formatTokens(usage.outputTokens, locale),
  });
}
