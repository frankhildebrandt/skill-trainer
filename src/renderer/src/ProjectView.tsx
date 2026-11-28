import { useState } from "react";
import { applyScenario, setupForm } from "@shared/manifest/apply";
import type { ScenarioOverview, SkillOverview } from "@shared/manifest/overview";
import type { FormState } from "@shared/types";
import { Empty } from "./Empty";
import { useI18n } from "./i18n";
import { FolderIcon } from "./icons";
import { ProjectSkillCard } from "./ProjectSkillCard";
import { useProjectOverview } from "./useProjectOverview";

/**
 * The project view: every skill of a project folder with its scenarios and training status.
 * Training a scenario hands a filled settings form to `onTrain`, which opens it as a training
 * tab; nothing starts on its own.
 */
export function ProjectView({
  active,
  initialWorkspace,
  baseForm,
  onTrain,
}: {
  active: boolean;
  initialWorkspace: string;
  /** The form whose open settings (provider, models, loop sizes) a new training inherits. */
  baseForm: FormState;
  onTrain: (form: FormState) => void;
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
    onTrain(applyScenario(baseForm, item.scenario, { workspace: overview.workspace, skillRoot: skill.root }));
  }

  function setUp(skill: SkillOverview) {
    if (!overview || !skill.root) return;
    onTrain(setupForm(baseForm, { workspace: overview.workspace, skillRoot: skill.root }));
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
                  <button type="button" onClick={() => project.show(api.createProjectManifest(overview.workspace, baseForm))}>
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
