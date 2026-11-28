import { Empty } from "./Empty";
import { FindingCard } from "./FindingCard";
import { useI18n } from "./i18n";
import { PulseIcon, SparkIcon } from "./icons";
import { agentLabel, runState, stateTone } from "./labels";
import { isLive } from "./live-run";
import { LiveMark } from "./LiveMark";
import { MarkdownView } from "./MarkdownView";
import { ReportCard } from "./ReportCard";
import { runDuration } from "./run-clock";
import type { SessionView } from "./session-view";
import { usageDetail, usageSummary } from "./usage-format";
import { useStickToBottom } from "./useStickToBottom";

/** The history column: notes, agent links with their usage, finding cards and the report, in arrival order. */
export function HistoryFeed({
  view,
  openRun,
  now,
  improved,
  notice,
  onOpenAgent,
  onApply,
  onOpenSession,
}: {
  view: SessionView;
  openRun: string | null;
  now: number;
  improved: boolean;
  notice: string | null;
  onOpenAgent: (runId: string) => void;
  onApply: () => void;
  onOpenSession: (sessionDir: string) => void;
}) {
  const { locale, t } = useI18n();
  const scroll = useStickToBottom();
  const { feed, runs, steps, summary } = view;
  return (
    <section className="feed">
      <div className="pane-head">
        <PulseIcon />
        <span>{t("app.history")}</span>
        {runs.length > 0 ? <span className="count">{t("app.runCount", { count: runs.length })}</span> : null}
      </div>
      <div className="sheet" onScroll={scroll.onScroll} ref={scroll.ref}>
        <div className="column">
          {feed.length === 0 ? (
            <Empty icon={<SparkIcon />} title={t("app.noRun")}>
              {t("app.noRunHelp")}
            </Empty>
          ) : null}
          {feed.map((item) => {
            if (item.type === "note") {
              return (
                <div key={item.id} className="msg enter">
                  <MarkdownView text={item.text} />
                </div>
              );
            }
            if (item.type === "agent") {
              const run = runs.find((entry) => entry.runId === item.runId);
              if (!run) return null;
              const classes = ["agent-link", "enter", isLive(run) ? "live" : "", run.runId === openRun ? "on" : ""];
              return (
                <button
                  key={item.id}
                  type="button"
                  className={classes.filter(Boolean).join(" ")}
                  onClick={() => onOpenAgent(run.runId)}
                >
                  <LiveMark run={run} />
                  <span className="agent-name">{agentLabel(run, t)}</span>
                  {run.usage ? (
                    <span className="agent-usage" title={usageDetail(run.usage, t, locale)}>{usageSummary(run.usage, t, locale)}</span>
                  ) : null}
                  <span className="agent-time">{runDuration(run, now)}</span>
                  <span className={`agent-state ${stateTone(run)}`}>{runState(run, t)}</span>
                </button>
              );
            }
            if (item.type === "finding") {
              const step = steps[item.index];
              if (!step) return null;
              return <FindingCard key={item.id} step={step} />;
            }
            return summary ? (
              <ReportCard key={item.id} summary={summary} improved={improved} notice={notice} onApply={onApply} onOpen={() => onOpenSession(summary.sessionDir)} />
            ) : null;
          })}
        </div>
      </div>
    </section>
  );
}
