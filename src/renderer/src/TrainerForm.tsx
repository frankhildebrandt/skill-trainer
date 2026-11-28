import { describeProvider, type ProviderKind } from "@shared/provider";
import { entryOf, providerEntries, type ProviderEntry } from "@shared/provider-menu";
import { useId, useRef } from "react";
import { matchesSkill } from "@shared/project-skill";
import type { Connection, ModelOption, ProjectSkill, FormState } from "@shared/types";
import { BudgetFields } from "./BudgetFields";
import { DocsAnchor } from "./DocsAnchor";
import { HelpLabel } from "./FieldHelp";
import { NumberField } from "./NumberField";
import { ScenarioField } from "./ScenarioField";
import { useI18n } from "./i18n";
import { useEndpointModels } from "./useEndpointModels";
import type { DocsLink } from "@shared/docs-links";
import type { HelpTopic } from "@shared/field-help";
import type { Translate, TranslationKey } from "@shared/i18n";

/**
 * The settings form of a training tab: provider, workflow, skill, task, verification, models
 * and budgets. Endpoint fields edit the tab's connection, which other tabs may share.
 */
export function TrainerForm({
  form,
  connection: provider,
  onConnectionChange,
  running,
  models: builtinModels,
  modelError: builtinModelError,
  skillName,
  projectSkills,
  skillsNote,
  onChange,
  onProviderChange,
  onChooseSkill,
  onChooseDestination,
  onChooseFolder,
  onPickRun,
  onDerive,
  onSaveScenario,
  deriving,
}: {
  form: FormState;
  connection: Connection;
  onConnectionChange: (connection: Connection) => void;
  running: boolean;
  deriving: boolean;
  models: ModelOption[];
  modelError?: string;
  skillName: string | null;
  projectSkills: ProjectSkill[];
  skillsNote: string | null;
  onChange: (form: FormState) => void;
  onProviderChange: (provider: ProviderKind) => void;
  onChooseSkill: () => void;
  onChooseDestination: () => void;
  onChooseFolder: () => void;
  onPickRun: () => void;
  onDerive: () => void;
  onSaveScenario: () => void;
}) {
  const { t } = useI18n();
  const descriptor = describeProvider(provider.kind);
  const entry = entryOf(provider.kind);
  const apiKeyAuth = descriptor.auth === "apiKeyEnv";
  const endpoint = useEndpointModels(provider.kind, provider.baseUrl, provider.apiKeyEnv);
  const models = apiKeyAuth ? endpoint.models : builtinModels;
  const modelError = apiKeyAuth ? endpoint.error : builtinModelError;
  const paths = useRef({ create: "", existing: "" });
  const workflow = form.workflow;
  const draft = workflow !== "train";
  const fineTune = !draft || form.trainAfterDraft;
  const locked = running || deriving;
  const deriveModelId = fineTune ? form.target.model : form.optimizer.model;
  const deriveModel = models.find((model) => model.id === deriveModelId)?.label ?? deriveModelId;

  function changeWorkflow(next: "train" | "pretrain" | "create") {
    const currentKey = workflow === "create" ? "create" : "existing";
    const nextKey = next === "create" ? "create" : "existing";
    paths.current[currentKey] = form.skillPath;
    onChange({ ...form, workflow: next, skillPath: paths.current[nextKey] });
  }

  return (
    <>
      <label>
        <HelpLabel text={t("form.provider")} topic="provider" />
        <select value={entry.id} disabled={locked} onChange={(event) => onProviderChange(selectedEntry(event.target.value).kinds[0])}>
          {PROVIDER_ENTRIES.map((item) => <option key={item.id} value={item.id}>{entryName(item, t)}</option>)}
        </select>
        {entry.choiceKey ? null : <ProviderNotes hintKey={descriptor.setupHintKey} docs={descriptor.setupDocs} error={apiKeyAuth ? "" : modelError ?? ""} />}
      </label>
      {entry.choiceKey ? <label>
        {t(entry.choiceKey)}
        <select value={provider.kind} disabled={locked} onChange={(event) => onProviderChange(event.target.value as ProviderKind)}>
          {entry.kinds.map((kind) => <option key={kind} value={kind}>{choiceName(kind, t)}</option>)}
        </select>
        <ProviderNotes hintKey={descriptor.setupHintKey} docs={descriptor.setupDocs} error={apiKeyAuth ? "" : modelError ?? ""} />
      </label> : null}
      {apiKeyAuth ? <>
        {descriptor.needsBaseUrl ? <label>{t("provider.url")}
          <input type="url" required value={provider.baseUrl} disabled={locked} onChange={(event) => onConnectionChange({ ...provider, baseUrl: event.target.value })} />
        </label> : null}
        <label>{t("provider.keyEnv")}
          <input value={provider.apiKeyEnv} disabled={locked} placeholder={descriptor.apiKeyEnv || "OPENAI_API_KEY"} onChange={(event) => onConnectionChange({ ...provider, apiKeyEnv: event.target.value })} />
          <small>{t("provider.keyHint")}</small>
        </label>
        <small>{t("provider.modelHint")}</small>
        {modelError ? <p role="status">{t("provider.listError", { reason: modelError })}</p> : null}
      </> : null}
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
      <div className="grid">
        {fineTune ? <ModelField custom={apiKeyAuth} label={t("form.targetModel")} help="targetModel" models={models} value={form.target.model} disabled={locked} onChange={(model) => onChange({ ...form, target: { ...form.target, model } })} /> : null}
        <ModelField custom={apiKeyAuth} label={t("form.optimizer")} help="optimizer" models={models} value={form.optimizer.model} disabled={locked} onChange={(model) => onChange({ ...form, optimizer: { ...form.optimizer, model } })} />
      </div>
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

/** A model select for sign-in providers, or a free model ID input with suggestions for key-based ones. */
function ModelField({ label, help, models, value, disabled, onChange, custom }: {
  custom?: boolean;
  label: string;
  help: HelpTopic;
  models: ModelOption[];
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const listId = useId();
  const choices = !value || models.some((model) => model.id === value) ? models : [{ id: value, label: value }, ...models];
  return (
    <label>
      <HelpLabel text={label} topic={help} />
      {custom ? <>
        <input required list={listId} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
        <datalist id={listId}>{models.map((model) => <option key={model.id} value={model.id}>{model.label}</option>)}</datalist>
      </> : <select value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)}>
        {!value ? <option value="">{t("runner.noModel")}</option> : null}
        {choices.map((model) => <option key={model.id} value={model.id}>{model.label}</option>)}
      </select>}
    </label>
  );
}

const PROVIDER_ENTRIES = providerEntries();

/** The provider select entry with this option value. */
function selectedEntry(id: string): ProviderEntry {
  return PROVIDER_ENTRIES.find((item) => item.id === id) ?? PROVIDER_ENTRIES[0];
}

/** The select label of an entry: a localized name for generic entries, else the product name. */
function entryName(entry: ProviderEntry, t: Translate): string {
  return entry.labelKey ? t(entry.labelKey) : entry.label;
}

/** The sign-in option label of a provider inside a vendor entry. */
function choiceName(kind: ProviderKind, t: Translate): string {
  const { choiceKey, label } = describeProvider(kind);
  return choiceKey ? t(choiceKey) : label;
}

/** The provider's setup note, as a notice with a documentation link when it has one, and a catalog error. */
function ProviderNotes({ hintKey, docs, error }: { hintKey?: TranslationKey; docs?: DocsLink; error: string }) {
  const { t } = useI18n();
  return <>
    {hintKey && docs ? <small className="provider-notice">
      {t(hintKey)} <DocsAnchor link={docs}>{t("help.learnMore")}</DocsAnchor>
    </small> : hintKey ? <small>{t(hintKey)}</small> : null}
    {error ? <small role="status">{error}</small> : null}
  </>;
}
