import type { ScenarioOverview, SkillOverview } from "@shared/manifest/overview";
import { useI18n } from "./i18n";
import { FileIcon } from "./icons";
import { recordLabel, statusLabel, statusTone, warningLabel } from "./project-labels";

/** One skill of the project: where it lives, its MCP URI, naming warnings and its scenarios. */
export function ProjectSkillCard({
  skill,
  onTrain,
  onSetUp,
}: {
  skill: SkillOverview;
  onTrain: (scenario: ScenarioOverview) => void;
  onSetUp: () => void;
}) {
  const { t } = useI18n();
  const missing = skill.root === null;
  return (
    <article className={missing ? "card project-skill dropped" : "card project-skill"}>
      <header>
        <strong><FileIcon />{skill.name}</strong>
        {missing ? <span className="scenario-status bad">{t("project.missing")}</span> : null}
      </header>
      <div className="project-facts">
        <code>{skill.key}</code>
        {skill.uri ? <code>{skill.uri}</code> : null}
      </div>
      {missing ? <p className="quiet">{t("project.missingHelp")}</p> : null}
      {skill.warnings.map((warning) => (
        <p key={warning.kind} className="project-warning" role="status">{warningLabel(warning, t)}</p>
      ))}
      {skill.scenarios.length > 0 ? (
        <ul className="scenarios">
          {skill.scenarios.map((item) => (
            <ScenarioRow key={item.scenario.id} item={item} disabled={missing} onTrain={() => onTrain(item)} />
          ))}
        </ul>
      ) : null}
      {skill.scenarios.length === 0 && !missing ? (
        <div className="scenario-empty">
          <p className="quiet">{t("project.unconfigured")}</p>
          <button type="button" onClick={onSetUp}>{t("project.configure")}</button>
        </div>
      ) : null}
    </article>
  );
}

/** A scenario with its status, its task, the last result and the button that opens its training. */
function ScenarioRow({ item, disabled, onTrain }: { item: ScenarioOverview; disabled: boolean; onTrain: () => void }) {
  const { locale, t } = useI18n();
  return (
    <li className="scenario">
      <div className="scenario-copy">
        <div className="scenario-head">
          <code>{item.scenario.id}</code>
          <span className={`scenario-status ${statusTone(item.status)}`}>{statusLabel(item, t)}</span>
        </div>
        <p className="scenario-task">{item.scenario.task}</p>
        {item.record ? <small>{recordLabel(item.record, locale, t)}</small> : null}
      </div>
      <button type="button" disabled={disabled} onClick={onTrain}>
        {t(item.status === "untrained" ? "project.train" : "project.retrain")}
      </button>
    </li>
  );
}
