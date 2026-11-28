import type { TranslationKey } from "@shared/i18n";
import { usageTotals, type RunUsage, type UsageTotals } from "@shared/usage";
import { useI18n } from "./i18n";
import { usageDetail, usageSummary } from "./usage-format";

const ROWS: ReadonlyArray<{ key: keyof UsageTotals; label: TranslationKey }> = [
  { key: "target", label: "usage.target" },
  { key: "optimizer", label: "usage.optimizer" },
  { key: "total", label: "usage.total" },
];

/**
 * The report's usage section: tokens and reported costs of the target model, the optimizer and
 * the whole session. Without a reported cost it says that only tokens are shown.
 */
export function UsageTable({ runs }: { runs: readonly RunUsage[] }) {
  const { locale, t } = useI18n();
  const totals = usageTotals(runs);
  if (!totals.total) return <p className="quiet">{t("usage.none")}</p>;
  return (
    <>
      <dl className="usage">
        {ROWS.map(({ key, label }) => {
          const usage = totals[key];
          if (!usage) return null;
          return (
            <div key={key} className={key === "total" ? "usage-row total" : "usage-row"}>
              <dt>{t(label)}</dt>
              <dd title={usageDetail(usage, t, locale)}>{usageSummary(usage, t, locale)}</dd>
            </div>
          );
        })}
      </dl>
      {totals.total.costUsd === undefined ? <p className="quiet">{t("usage.costNote")}</p> : null}
    </>
  );
}
