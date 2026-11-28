import { Empty } from "./Empty";
import { useI18n } from "./i18n";
import { ExternalIcon, TerminalIcon } from "./icons";
import { agentLabel, runState, tabLabel } from "./labels";
import { isLive, type LiveRun } from "./live-run";
import { LiveMark } from "./LiveMark";
import { runDuration } from "./run-clock";
import { StreamBlocks } from "./StreamBlocks";
import type { StickToBottom } from "./useStickToBottom";

/** The agent column: tabs of opened agents and the live stream of the shown one. */
export function AgentPane({
  runs,
  tabs,
  openRun,
  now,
  scroll,
  onSelect,
  onClose,
  onOpenPath,
}: {
  runs: LiveRun[];
  tabs: string[];
  openRun: string | null;
  now: number;
  scroll: StickToBottom;
  onSelect: (runId: string) => void;
  onClose: (runId: string) => void;
  onOpenPath: (target: string) => void;
}) {
  const { t } = useI18n();
  const activeRun = runs.find((run) => run.runId === openRun);
  const keptWorkspace = activeRun?.trajectory?.keptWorkspace;
  return (
    <section className="logs">
      <div className="tabs" role="tablist">
        {tabs.length === 0 ? (
          <span className="tab-hint">
            <TerminalIcon />
            {t("app.agents")}
          </span>
        ) : null}
        {tabs.map((tab) => {
          const run = runs.find((item) => item.runId === tab);
          const live = run ? isLive(run) : false;
          return (
            <div key={tab} className={tab === openRun ? "tab on" : "tab"}>
              <button type="button" role="tab" aria-selected={tab === openRun} onClick={() => onSelect(tab)}>
                {live ? <span className="spin" aria-hidden="true" /> : null}
                {run ? tabLabel(run, t) : tab}
              </button>
              <button type="button" className="tab-x" aria-label={t("app.closeTab")} onClick={() => onClose(tab)}>
                ×
              </button>
            </div>
          );
        })}
      </div>
      <div className="sheet" onScroll={scroll.onScroll} ref={scroll.ref}>
        <div className="column switch" key={activeRun?.runId ?? "none"}>
          {activeRun ? (
            <>
              <div className="agent-head">
                <LiveMark run={activeRun} />
                <div>
                  <strong>{agentLabel(activeRun, t)}</strong>
                  <p>
                    {runState(activeRun, t)}
                    {runDuration(activeRun, now) ? ` · ${runDuration(activeRun, now)}` : ""}
                  </p>
                </div>
              </div>
              {activeRun.blocks.length > 0 ? (
                <div className="stream">
                  <StreamBlocks blocks={activeRun.blocks} />
                </div>
              ) : (
                <p className="quiet waiting">{t("app.waiting")}</p>
              )}
              {keptWorkspace ? (
                <button type="button" className="align-start" onClick={() => onOpenPath(keptWorkspace)}>
                  <ExternalIcon />
                  {t("app.openCopy")}
                </button>
              ) : null}
            </>
          ) : (
            <Empty icon={<TerminalIcon />} title={t("app.noAgent")}>
              {t("app.noAgentHelp")}
            </Empty>
          )}
        </div>
      </div>
    </section>
  );
}
