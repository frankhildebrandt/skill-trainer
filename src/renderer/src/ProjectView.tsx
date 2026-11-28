import { useState } from "react";
import { applyScenario, setupForm, type AppliedForm } from "@shared/manifest/apply";
import type { ScenarioOverview, SkillOverview } from "@shared/manifest/overview";
import { settingsFile } from "@shared/settings";
import type { Connection, FormState, TrainingDefaults } from "@shared/types";
import { Empty } from "./Empty";
import { useI18n } from "./i18n";
import { FolderIcon } from "./icons";
import { ProjectSkillCard } from "./ProjectSkillCard";
import { useProjectOverview } from "./useProjectOverview";

/**
 * The project view: every skill of a project folder with its scenarios and training status.
 * Training a scenario hands a filled settings form and the connections it needs to `onTrain`,
 * which opens it as a training tab; nothing starts on its own.
 */
export function ProjectView({
  active,
  initialWorkspace,
  baseForm,
  defaults,
  connections,
  onTrain,
}: {
  active: boolean;
  initialWorkspace: string;
  /** The form whose open settings (provider, models, loop sizes) a new training inherits. */
  baseForm: FormState;
  /** The app's training defaults; a scenario's own values become the new tab's overrides. */
  defaults: TrainingDefaults;
  connections: Connection[];
  onTrain: (applied: AppliedForm) => void;
}) {
  const { t } = useI18n();
  const api = window.trainer;
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const project = useProjectOverview(api, workspace, active);
  const { overview } = project;

  async function chooseFolder() {
    const picked = await api.pickFolder();
    if (picked) setWorkspace(picked);
  }

  function train(skill: SkillOverview, item: ScenarioOverview) {
    if (!overview || !skill.root) return;
    onTrain(applyScenario(baseForm, defaults, connections, item.scenario, { workspace: overview.workspace, skillRoot: skill.root }));
  }

  function setUp(skill: SkillOverview) {
    if (!overview || !skill.root) return;
    onTrain({ form: setupForm(baseForm, { workspace: overview.workspace, skillRoot: skill.root }), connections });
  }

  return (
    <div className="workspace project" hidden={!active}>
      <div className="pane-head">
        <FolderIcon />
        <span>{t("project.skills")}</span>
        {overview ? <span className="count">{t("project.skillCount", { count: overview.skills.length })}</span> : null}
      </div>
      <div className="sheet">
        <div className="column">
          <label className="project-folder">
            {t("project.folder")}
            <div className="row">
              <input readOnly value={workspace} placeholder={t("form.projectFolder")} />
              <button type="button" onClick={() => void chooseFolder()}>{t("form.choose")}</button>
              <button type="button" onClick={project.reload} disabled={!workspace.trim()}>{t("project.refresh")}</button>
            </div>
          </label>
          {project.error ? <p className="project-warning" role="alert">{project.error}</p> : null}
          {overview ? (
            <>
              <div className="project-manifest">
                <p className="quiet">{overview.manifestPath ? t("project.manifestAt", { path: overview.manifestPath }) : t("project.noManifest")}</p>
                {overview.manifestPath ? null : (
                  <button type="button" onClick={() => project.show(api.createProjectManifest(overview.workspace, settingsFile(connections, defaults, baseForm)))}>
                    {t("project.createManifest")}
                  </button>
                )}
              </div>
              {overview.problems.map((problem) => <p key={problem} className="project-warning" role="alert">{problem}</p>)}
              {overview.skills.length === 0 ? <p className="quiet">{t("app.noSkills")}</p> : null}
              {overview.skills.map((skill) => (
                <ProjectSkillCard key={skill.key} skill={skill} onTrain={(item) => train(skill, item)} onSetUp={() => setUp(skill)} />
              ))}
            </>
          ) : null}
          {!overview && !project.error && !workspace.trim() ? (
            <Empty icon={<FolderIcon />} title={t("project.noFolder")}>{t("project.noFolderHelp")}</Empty>
          ) : null}
        </div>
      </div>
    </div>
  );
}
