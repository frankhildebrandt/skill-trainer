import { useRef } from "react";
import type { Connection, ProjectSkill, TabAssignment, TrainingDefaults } from "@shared/types";
import { AdvancedFields } from "./AdvancedFields";
import { HelpLabel } from "./FieldHelp";
import { SkillField } from "./SkillField";
import { TaskFields } from "./TaskFields";
import { useI18n } from "./i18n";
import type { RoleCatalog } from "./role-catalog";
import { deriveRole, fineTunes, followsTarget, type RoleName } from "./role-form";
import { RoleFields } from "./RoleFields";

/** A role's connection and the models it offers. */
export interface RoleView {
  connection: Connection;
  catalog: RoleCatalog;
}

/**
 * The form of a training tab: the connection and model of each role, workflow, skill, task,
 * verification and goal. Training values deviating from the app-wide defaults sit in the
 * collapsible "Advanced" section. Connections are only chosen here; they are edited on the
 * settings page.
 */
export function TrainerForm({
  form,
  defaults,
  connections,
  roles,
  running,
  skillName,
  projectSkills,
  skillsNote,
  onChange,
  onConnectionSelect,
  onFollowTarget,
  onEditConnection,
  onChooseSkill,
  onChooseDestination,
  onChooseFolder,
  onPickRun,
  onDerive,
  onSaveScenario,
  deriving,
}: {
  form: TabAssignment;
  defaults: TrainingDefaults;
  connections: Connection[];
  roles: Record<RoleName, RoleView>;
  running: boolean;
  deriving: boolean;
  skillName: string | null;
  projectSkills: ProjectSkill[];
  skillsNote: string | null;
  onChange: (form: TabAssignment) => void;
  onConnectionSelect: (role: RoleName, connectionId: string) => void;
  onFollowTarget: () => void;
  onEditConnection: (connectionId: string) => void;
  onChooseSkill: () => void;
  onChooseDestination: () => void;
  onChooseFolder: () => void;
  onPickRun: () => void;
  onDerive: () => void;
  onSaveScenario: () => void;
}) {
  const { t } = useI18n();
  const paths = useRef({ create: "", existing: "" });
  const workflow = form.workflow;
  const draft = workflow !== "train";
  const fineTune = fineTunes(form);
  const locked = running || deriving;
  const derivingRole = deriveRole(form);
  const deriveModelId = form[derivingRole].model;
  const deriveModel = roles[derivingRole].catalog.models.find((model) => model.id === deriveModelId)?.label ?? deriveModelId;

  /** The fields of one role, bound to its part of the form. */
  function roleFields(role: RoleName) {
    const follow = role === "optimizer" && fineTune ? { following: followsTarget(form), target: roles.target.connection } : undefined;
    return <RoleFields
      role={role}
      connections={connections}
      connection={roles[role].connection}
      catalog={roles[role].catalog}
      model={form[role].model}
      follow={follow}
      disabled={locked}
      onConnectionSelect={(connectionId) => onConnectionSelect(role, connectionId)}
      onFollowTarget={onFollowTarget}
      onEditConnection={onEditConnection}
      onModelChange={(model) => onChange({ ...form, [role]: { ...form[role], model } })}
    />;
  }

  function changeWorkflow(next: "train" | "pretrain" | "create") {
    const currentKey = workflow === "create" ? "create" : "existing";
    const nextKey = next === "create" ? "create" : "existing";
    paths.current[currentKey] = form.skillPath;
    onChange({ ...form, workflow: next, skillPath: paths.current[nextKey] });
  }

  return (
    <>
      {fineTune ? roleFields("target") : null}
      {roleFields("optimizer")}
      <label>
        <HelpLabel text={t("form.workflow")} topic="workflow" />
        <select value={workflow} disabled={locked} onChange={(event) => changeWorkflow(event.target.value as typeof workflow)}>
          <option value="train">{t("form.fineTune")}</option>
          <option value="pretrain">{t("form.pretrain")}</option>
          <option value="create">{t("form.create")}</option>
        </select>
      </label>
      {workflow === "create" ? (
        <>
          <label>
            {t("form.skillName")}
            <input
              value={form.skillName}
              disabled={locked}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              placeholder={t("form.skillNamePlaceholder")}
              onChange={(event) => onChange({ ...form, skillName: event.target.value })}
            />
          </label>
          <label>
            {t("form.newSkillFolder")}
            <div className="row">
              <input
                value={form.skillPath}
                disabled={locked}
                required
                placeholder={t("form.newSkillPath")}
                onChange={(event) => onChange({ ...form, skillPath: event.target.value })}
              />
              <button type="button" onClick={onChooseDestination} disabled={locked}>{t("form.choose")}</button>
            </div>
            <small>{t("form.createFolderHint")}</small>
          </label>
        </>
      ) : null}
      <label>
        {t("form.project")}
        <div className="row">
          <input readOnly required value={form.workspacePath} placeholder={t("form.projectFolder")} />
          <button type="button" onClick={onChooseFolder} disabled={locked}>{t("form.choose")}</button>
        </div>
        <small>{[draft ? t("form.readProjectHint") : "", fineTune ? t("form.isolationHint") : ""].filter(Boolean).join(" ")}</small>
      </label>
      {workflow !== "create" ? (
        <>
          <SkillField
            form={form}
            running={locked}
            skillName={skillName}
            projectSkills={projectSkills}
            skillsNote={skillsNote}
            onChange={onChange}
            onChooseSkill={onChooseSkill}
          />
          <div className="field">
            <div className="field-head">
              <span>{t("form.fromSkill")}</span>
              <button
                type="button"
                onClick={onDerive}
                disabled={locked || !form.skillPath.trim() || !deriveModelId.trim()}
                title={form.skillPath.trim() ? t("form.deriveTitle", { model: deriveModel }) : t("form.chooseSkillFirst")}
              >
                {t(deriving ? "form.analyzing" : "form.fillWithModel")}
              </button>
            </div>
            <small>{t("form.deriveHint", { model: deriveModel })}</small>
          </div>
        </>
      ) : null}
      {draft ? (
        <>
          <label>
            {workflow === "create" ? t("form.describeSkill") : t("form.pretrainGoal")}
            <textarea
              value={form.skillBrief}
              disabled={locked}
              required
              rows={5}
              placeholder={t("form.briefPlaceholder")}
              onChange={(event) => onChange({ ...form, skillBrief: event.target.value })}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={form.trainAfterDraft}
              disabled={locked}
              onChange={(event) => onChange({ ...form, trainAfterDraft: event.target.checked })}
            />
            {t("form.fineTuneAfter")}
          </label>
          <p className="quiet">{t("form.draftHint")}</p>
        </>
      ) : null}
      {fineTune ? <TaskFields form={form} disabled={locked} onChange={onChange} onPickRun={onPickRun} onSaveScenario={onSaveScenario} /> : null}
      <fieldset className="choice" disabled={locked}>
        <legend><HelpLabel text={t("form.scope")} topic="scope" /></legend>
        <label className="check">
          <input type="radio" name="skillScope" checked={form.skillScope !== "specific"} onChange={() => onChange({ ...form, skillScope: "general" })} />
          {t("form.general")}
        </label>
        <label className="check">
          <input type="radio" name="skillScope" checked={form.skillScope === "specific"} onChange={() => onChange({ ...form, skillScope: "specific" })} />
          {fineTune ? t("form.thisTask") : t("form.thisPurpose")}
        </label>
        {workflow === "train" ? (
          <label>
            {t("form.ownWords")}
            <textarea
              value={form.skillBrief}
              disabled={locked}
              rows={3}
              placeholder={t("form.goalPlaceholder")}
              onChange={(event) => onChange({ ...form, skillBrief: event.target.value })}
            />
          </label>
        ) : null}
      </fieldset>
      <AdvancedFields form={form} defaults={defaults} fineTune={fineTune} disabled={locked} onChange={onChange} />
    </>
  );
}
