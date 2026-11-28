import { changedLines } from "@shared/text-diff";
import type { SessionSummary } from "@shared/types";
import { fileChanges } from "./file-changes";
import { useI18n } from "./i18n";
import { CheckIcon, ExternalIcon, SparkIcon } from "./icons";
import { stepTitle } from "./labels";
import { MarkdownView } from "./MarkdownView";
import { measuredImprovement, reportBody, resultTitle } from "./report";
import { ScoreBar } from "./ScoreBar";
import { UsageTable } from "./UsageTable";

/** The final session report: verdict, scores, skill diffs, accepted optimizations, usage and apply action. */
export function ReportCard({
  summary,
  improved,
  notice,
  onApply,
  onOpen,
}: {
  summary: SessionSummary;
  improved: boolean;
  notice: string | null;
  onApply: () => void;
  onOpen: () => void;
}) {
  const { locale, t } = useI18n();
  const skillDiff = changedLines(summary.originalSkill, summary.bestSkill);
  const files = fileChanges(summary, t);
  const accepted = summary.steps.filter((step) => step.accepted && step.kind !== "baseline");
  return (
    <article className={improved ? "card report enter improved" : "card report enter"}>
      <header>
        <strong>
          <SparkIcon />
          {t("app.report")}
        </strong>
        <span className={measuredImprovement(summary) ? "tag ok" : "tag"}>{resultTitle(summary, locale)}</span>
      </header>
      <MarkdownView text={reportBody(summary, locale)} />
      {summary.best.runs > 0 ? <ScoreBar before={summary.baseline.gate} after={summary.best.gate} /> : null}
      <h3>{t("app.changes")}</h3>
      {skillDiff ? (
        <pre>
          <code>{`SKILL.md\n${skillDiff}`}</code>
        </pre>
      ) : (
        <p className="quiet">{t("app.unchanged")}</p>
      )}
      {files.map((file) => (
        <pre key={file.path}>
          <code>{`${file.path}\n${file.diff}`}</code>
        </pre>
      ))}
      <h3>{t("app.optimizations")}</h3>
      {accepted.length === 0 ? <p className="quiet">{t("app.noOptimization")}</p> : null}
      {accepted.map((step) => (
        <div key={`${step.kind}-${step.index}`} className="opt">
          <strong>{stepTitle(step, t)}</strong>
          {step.reasoning ? <MarkdownView text={step.reasoning} /> : null}
        </div>
      ))}
      <h3>{t("usage.title")}</h3>
      <UsageTable runs={summary.usage ?? []} />
      <div className="actions">
        <button type="button" className="primary" disabled={!improved} onClick={onApply}>
          <CheckIcon />
          {t("app.applyChanges")}
        </button>
        <button type="button" onClick={onOpen}>
          <ExternalIcon />
          {t("app.openSession")}
        </button>
      </div>
      {notice ? <p className="quiet notice enter">{notice}</p> : null}
    </article>
  );
}
