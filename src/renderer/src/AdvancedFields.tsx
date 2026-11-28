import { countOverrides, resolveTraining, withOverrides } from "@shared/training-overrides";
import type { TabAssignment, TrainingDefaults } from "@shared/types";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";
import { TrainingFields } from "./TrainingFields";

/**
 * The collapsible "Advanced" section of a training tab: the empty-repository gate and the
 * training values. Edits become the tab's overrides; a value equal to its default is none, so
 * the tab keeps following that default.
 */
export function AdvancedFields({ form, defaults, fineTune, disabled, onChange }: {
  form: TabAssignment;
  defaults: TrainingDefaults;
  fineTune: boolean;
  disabled: boolean;
  onChange: (form: TabAssignment) => void;
}) {
  const { t } = useI18n();
  const count = countOverrides(form.overrides);
  return (
    <details className="settings-details advanced">
      <summary>
        <HelpLabel text={t("form.advanced")} topic="advanced" />
        {count > 0 ? <span className="override-count">{count === 1 ? t("form.oneOverride") : t("form.overrideCount", { count })}</span> : null}
      </summary>
      <div className="advanced-body">
        <small>{t("form.advancedHint")}</small>
        {fineTune ? (
          <label className="check">
            <input type="checkbox" checked={form.gateOnEmptyRepo} disabled={disabled} onChange={(event) => onChange({ ...form, gateOnEmptyRepo: event.target.checked })} />
            <HelpLabel text={t("form.emptyGate")} topic="emptyGate" />
          </label>
        ) : null}
        <TrainingFields
          values={resolveTraining(defaults, form.overrides)}
          fineTune={fineTune}
          disabled={disabled}
          onChange={(patch) => onChange({ ...form, overrides: withOverrides(defaults, form.overrides, patch) })}
        />
        {count > 0 ? (
          <button type="button" className="ghost" disabled={disabled} onClick={() => onChange({ ...form, overrides: {} })}>{t("form.resetOverrides")}</button>
        ) : null}
      </div>
    </details>
  );
}
