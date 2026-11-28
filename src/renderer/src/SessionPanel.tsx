import type { ReactNode } from "react";
import type { SessionEstimate } from "@shared/estimate";
import type { TokenUsage } from "@shared/usage";
import { useI18n } from "./i18n";
import { PlayIcon, StopIcon } from "./icons";
import { phaseLabel } from "./labels";
import type { ViewPhase } from "./session-view";
import { usageDetail, usageSummary } from "./usage-format";

/**
 * The settings column: the form, the run estimate with its budget warning, the session's usage
 * so far, and start and cancel.
 */
export function SessionPanel({
  children,
  estimate,
  runBudget,
  usage,
  running,
  deriving,
  phase,
  onStart,
  onCancel,
}: {
  children: ReactNode;
  estimate: SessionEstimate;
  runBudget: number | null;
  /** Summed usage of the current session, once any agent reported some. */
  usage?: TokenUsage;
  running: boolean;
  deriving: boolean;
  phase: ViewPhase;
  onStart: () => void;
  onCancel: () => void;
}) {
  const { locale, t } = useI18n();
  return (
    <form
      className="panel"
      onSubmit={(event) => {
        event.preventDefault();
        onStart();
      }}
    >
      <div className="panel-scroll">{children}</div>
      <div className="panel-foot">
        <p className="estimate">
          {t("app.estimate", { total: estimate.total, attempts: estimate.attempts, optimizer: estimate.optimizer })}
          {estimate.checks ? ` · ${t("app.checkEstimate", { count: estimate.checks })}` : ""}
        </p>
        {runBudget !== null && estimate.total > runBudget ? (
          <p className="budget-error" role="status">{t("app.budgetExceeded")}</p>
        ) : null}
        {usage ? (
          <p className="estimate usage-live" role="status" title={usageDetail(usage, t, locale)}>
            {t("usage.live", { usage: usageSummary(usage, t, locale) })}
          </p>
        ) : null}
        <div className="actions">
          <button type="submit" className={running ? "primary busy" : "primary"} disabled={running || deriving}>
            {running ? <span className="spin" aria-hidden="true" /> : <PlayIcon />}
            <span className="label">{running ? phaseLabel(phase, t) : t("app.start")}</span>
          </button>
          <button type="button" className="danger" onClick={onCancel} disabled={!running}>
            <StopIcon />
            {t("app.cancel")}
          </button>
        </div>
      </div>
    </form>
  );
}
