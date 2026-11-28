import type { StepRecord } from "@shared/types";
import { pct } from "./format";
import { useI18n } from "./i18n";
import { stepTitle } from "./labels";
import { MarkdownView } from "./MarkdownView";
import { ScoreBar } from "./ScoreBar";

/** One optimization step in the history: verdict, reasoning, gate scores and applied edits. */
export function FindingCard({ step }: { step: StepRecord }) {
  const { locale, t } = useI18n();
  const edits = [
    ...step.applied.map((edit) => `${edit.op}: ${edit.content || edit.target}`),
    ...(step.appliedFiles ?? []).map((edit) => `${edit.op} ${edit.path}: ${edit.content || edit.target || ""}`),
  ];
  return (
    <article className={`card enter ${step.accepted ? "kept" : "dropped"}`}>
      <header>
        <strong>{stepTitle(step, t)}</strong>
        <span className={step.accepted ? "tag ok" : "tag"}>{t(step.accepted ? "app.accepted" : "app.rejected")}</span>
      </header>
      {step.reasoning ? <MarkdownView text={step.reasoning} /> : null}
      {step.selectionAfter ? (
        <div className="score">
          <ScoreBar before={step.selectionBefore.gate} after={step.selectionAfter.gate} />
          <p className="mono">
            {`${pct(step.selectionBefore.gate, locale)} → ${pct(step.selectionAfter.gate, locale)} · ${t("app.paired", { candidate: step.selectionAfter.passes, incumbent: step.selectionBefore.passes, runs: step.selectionAfter.runs })}`}
          </p>
        </div>
      ) : (
        <p className="mono">{t("app.noGate")}</p>
      )}
      {edits.length > 0 ? (
        <pre>
          <code>{edits.join("\n\n")}</code>
        </pre>
      ) : null}
    </article>
  );
}
