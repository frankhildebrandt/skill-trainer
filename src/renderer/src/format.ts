import type { Locale } from "@shared/i18n";

/** A 0–1 score as a percentage with one decimal, in the UI language. */
export function pct(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value * 100);
}

/** A 0–1 score as a CSS width percentage within 0–100. */
export function clampPct(value: number): number {
  return Math.min(100, Math.max(0, value * 100));
}

/** The message of a thrown value, for notes and status lines. */
export function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
