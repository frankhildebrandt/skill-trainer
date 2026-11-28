import { SCENARIO_ID_PATTERN } from "@shared/manifest/scenario-id";
import type { TabAssignment } from "@shared/types";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";

/**
 * The scenario ID of a training and the button that saves task and check under it in the
 * project manifest. Saving needs a project, a skill and an ID.
 */
export function ScenarioField({
  form,
  disabled,
  onChange,
  onSave,
}: {
  form: TabAssignment;
  disabled: boolean;
  onChange: (form: TabAssignment) => void;
  onSave: () => void;
}) {
  const { t } = useI18n();
  const ready = Boolean(form.scenarioId.trim() && form.workspacePath.trim() && form.skillPath.trim());
  return (
    <label>
      <HelpLabel text={t("form.scenario")} topic="scenario" />
      <div className="row">
        <input
          value={form.scenarioId}
          disabled={disabled}
          pattern={SCENARIO_ID_PATTERN}
          placeholder={t("form.scenarioPlaceholder")}
          onChange={(event) => onChange({ ...form, scenarioId: event.target.value })}
        />
        <button type="button" onClick={onSave} disabled={disabled || !ready}>{t("form.saveScenario")}</button>
      </div>
      <small>{t("form.scenarioHint")}</small>
    </label>
  );
}
