import type { TabAssignment } from "@shared/types";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";
import { ScenarioField } from "./ScenarioField";

/**
 * What a fine-tuning tab is measured on: the task with its variants, the verification and,
 * for fine-tuning an existing skill, the manifest scenario.
 */
export function TaskFields({ form, disabled, onChange, onPickRun, onSaveScenario }: {
  form: TabAssignment;
  disabled: boolean;
  onChange: (form: TabAssignment) => void;
  onPickRun: () => void;
  onSaveScenario: () => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <div className="field">
        <div className="field-head">
          <HelpLabel text={t("form.task")} topic="task" />
          <button
            type="button"
            onClick={onPickRun}
            disabled={disabled || !form.workspacePath.trim()}
            title={form.workspacePath.trim() ? t("form.runTitle") : t("form.chooseProjectFirst")}
          >
            {t("form.fromRuns")}
          </button>
        </div>
        <textarea
          value={form.task}
          disabled={disabled}
          required
          onChange={(event) => onChange({ ...form, task: event.target.value })}
          rows={4}
          placeholder={t("form.taskPlaceholder")}
        />
        <small>{t("form.runHint")}</small>
      </div>
      <label>
        <HelpLabel text={t("form.extraTasks")} topic="extraTasks" />
        <textarea value={form.extraTasks} disabled={disabled} onChange={(event) => onChange({ ...form, extraTasks: event.target.value })} rows={2} placeholder={t("form.extraPlaceholder")} />
      </label>
      <fieldset className="choice" disabled={disabled}>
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
          <input value={form.verifyCommand} required disabled={disabled} onChange={(event) => onChange({ ...form, verifyCommand: event.target.value })} placeholder="npm test" />
        </label>
      ) : null}
      {form.workflow === "train" ? <ScenarioField form={form} disabled={disabled} onChange={onChange} onSave={onSaveScenario} /> : null}
    </>
  );
}
