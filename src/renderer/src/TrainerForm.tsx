import type { ProviderKind } from "@shared/provider";
import { useRef } from "react";
import { matchesSkill } from "@shared/project-skill";
import type { Connection, ProjectSkill, FormState } from "@shared/types";
import { BudgetFields } from "./BudgetFields";
import { HelpLabel } from "./FieldHelp";
import { NumberField } from "./NumberField";
import { ScenarioField } from "./ScenarioField";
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
 * The settings form of a training tab: the provider and model of each role, workflow, skill,
 * task, verification and budgets. Endpoint fields edit a role's connection, which other roles
 * and tabs may share.
 */
export function TrainerForm({
  form,
  roles,
  onConnectionChange,
  running,
  skillName,
  projectSkills,
  skillsNote,
  onChange,
  onProviderChange,
  onFollowTarget,
  onChooseSkill,
  onChooseDestination,
  onChooseFolder,
  onPickRun,
  onDerive,
  onSaveScenario,
  deriving,
}: {
  form: FormState;
  roles: Record<RoleName, RoleView>;
  onConnectionChange: (connection: Connection) => void;
  running: boolean;
  deriving: boolean;
  skillName: string | null;
  projectSkills: ProjectSkill[];
  skillsNote: string | null;
  onChange: (form: FormState) => void;
  onProviderChange: (role: RoleName, provider: ProviderKind) => void;
  onFollowTarget: () => void;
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
    const follow = role === "optimizer" && fineTune ? { following: followsTarget(form), targetName: roles.target.connection.name } : undefined;
    return <RoleFields
      role={role}
      connection={roles[role].connection}
      catalog={roles[role].catalog}
      model={form[role].model}
      follow={follow}
      disabled={locked}
      onProviderChange={(kind) => onProviderChange(role, kind)}
      onFollowTarget={onFollowTarget}
      onConnectionChange={onConnectionChange}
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
      {fineTune ? (
        <>
          <div className="field">
            <div className="field-head">
              <HelpLabel text={t("form.task")} topic="task" />
              <button
                type="button"
                onClick={onPickRun}
                disabled={locked || !form.workspacePath.trim()}
                title={form.workspacePath.trim() ? t("form.runTitle") : t("form.chooseProjectFirst")}
              >
                {t("form.fromRuns")}
              </button>
            </div>
            <textarea
              value={form.task}
              disabled={locked}
              required
              onChange={(event) => onChange({ ...form, task: event.target.value })}
              rows={4}
              placeholder={t("form.taskPlaceholder")}
            />
            <small>{t("form.runHint")}</small>
          </div>
          <label>
            <HelpLabel text={t("form.extraTasks")} topic="extraTasks" />
            <textarea value={form.extraTasks} disabled={locked} onChange={(event) => onChange({ ...form, extraTasks: event.target.value })} rows={2} placeholder={t("form.extraPlaceholder")} />
          </label>
          <fieldset className="choice" disabled={locked}>
            <legend><HelpLabel text={t("form.verification")} topic="verification" /></legend>
            <label className="check">
              <input type="radio" name="verifyMode" checked={form.verifyMode === "command"} onChange={() => onChange({ ...form, verifyMode: "command" })} />
              {t("form.testCommand")}
            </label>
            <label className="check">
              <input type="radio" name="verifyMode" checked={form.verifyMode === "agent"} onChange={() => onChange({ ...form, verifyMode: "agent" })} />
              {t("form.agentCheck")}
            </label>
          </fieldset>
          {form.verifyMode === "command" ? (
            <label>
              {t("form.testCommand")}
              <input value={form.verifyCommand} required disabled={locked} onChange={(event) => onChange({ ...form, verifyCommand: event.target.value })} placeholder="npm test" />
            </label>
          ) : null}
          {workflow === "train" ? <ScenarioField form={form} disabled={locked} onChange={onChange} onSave={onSaveScenario} /> : null}
        </>
      ) : null}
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
      {fineTune ? (
        <>
          <div className="grid nums">
            <NumberField label={t("form.steps")} help="steps" value={form.steps} disabled={locked} onChange={(steps) => onChange({ ...form, steps })} />
            <NumberField label={t("form.training")} help="training" value={form.trainBatch} disabled={locked} onChange={(trainBatch) => onChange({ ...form, trainBatch })} />
            <NumberField label={t("form.gate")} help="gate" value={form.selectionRepeats} disabled={locked} onChange={(selectionRepeats) => onChange({ ...form, selectionRepeats })} />
            <NumberField label={t("form.parallel")} help="parallel" value={form.concurrency} disabled={locked} onChange={(concurrency) => onChange({ ...form, concurrency })} />
          </div>
          <label className="check">
            <input type="checkbox" checked={form.gateOnEmptyRepo} disabled={locked} onChange={(event) => onChange({ ...form, gateOnEmptyRepo: event.target.checked })} />
            <HelpLabel text={t("form.emptyGate")} topic="emptyGate" />
          </label>
          <label className="check">
            <input type="checkbox" checked={form.slowUpdate} disabled={locked} onChange={(event) => onChange({ ...form, slowUpdate: event.target.checked })} />
            <HelpLabel text={t("form.slowUpdate")} topic="slowUpdate" />
          </label>
          <details className="settings-details">
            <summary><HelpLabel text={t("form.timeouts")} topic="timeouts" /></summary>
            <div className="grid">
              <NumberField label={t("form.attemptMinutes")} value={form.attemptTimeoutMin} disabled={locked} onChange={(attemptTimeoutMin) => onChange({ ...form, attemptTimeoutMin })} />
              <NumberField label={t("form.verifySeconds")} value={form.verifyTimeoutSec} disabled={locked} onChange={(verifyTimeoutSec) => onChange({ ...form, verifyTimeoutSec })} />
            </div>
          </details>
        </>
      ) : null}
      {!form.budget.unlimited ? <NumberField label={t("form.learningRate")} help="learningRate" value={form.learningRate} disabled={locked} onChange={(learningRate) => onChange({ ...form, learningRate })} /> : null}
      <BudgetFields form={form} running={locked} onChange={onChange} />
    </>
  );
}

/** Skill selection: a select of the project's skills plus a path picker. */
function SkillField({
  form,
  running,
  skillName,
  projectSkills,
  skillsNote,
  onChange,
  onChooseSkill,
}: {
  form: FormState;
  running: boolean;
  skillName: string | null;
  projectSkills: ProjectSkill[];
  skillsNote: string | null;
  onChange: (form: FormState) => void;
  onChooseSkill: () => void;
}) {
  const { t } = useI18n();
  const selected = projectSkills.find((skill) => matchesSkill(form.skillPath, skill.root))?.root ?? "";
  return (
    <label>
      {t("form.skill")}
      {form.workspacePath.trim() ? (
        <select
          value={selected}
          disabled={running || projectSkills.length === 0}
          onChange={(event) => onChange({ ...form, skillPath: event.target.value })}
        >
          <option value="">{projectSkills.length === 0 ? t("form.noProjectSkill") : t("form.projectSkill")}</option>
          {projectSkills.map((skill) => (
            <option key={skill.root} value={skill.root}>
              {skill.name} · {skill.relative}
            </option>
          ))}
        </select>
      ) : null}
      <div className="row">
        <input readOnly value={form.skillPath} placeholder={t("form.skillPath")} />
        <button type="button" onClick={onChooseSkill} disabled={running}>{t("form.choose")}</button>
      </div>
      {skillName ? <small>{skillName}</small> : null}
      {skillsNote ? <small>{skillsNote}</small> : null}
    </label>
  );
}
