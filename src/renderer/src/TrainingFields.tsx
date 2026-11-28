import type { TrainingDefaults } from "@shared/types";
import { BudgetFields } from "./BudgetFields";
import { HelpLabel } from "./FieldHelp";
import { NumberField } from "./NumberField";
import { useI18n } from "./i18n";

/**
 * The training values: loop sizes, slow update, time limits, learning rate and budgets. The
 * settings page edits the defaults with it, a tab's "Advanced" section its overrides. Without
 * fine-tuning only the values a draft uses are shown.
 */
export function TrainingFields({ values, fineTune, disabled, onChange }: {
  values: TrainingDefaults;
  fineTune: boolean;
  disabled: boolean;
  onChange: (patch: Partial<TrainingDefaults>) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      {fineTune ? (
        <>
          <div className="grid nums">
            <NumberField label={t("form.steps")} help="steps" value={values.steps} disabled={disabled} onChange={(steps) => onChange({ steps })} />
            <NumberField label={t("form.training")} help="training" value={values.trainBatch} disabled={disabled} onChange={(trainBatch) => onChange({ trainBatch })} />
            <NumberField label={t("form.gate")} help="gate" value={values.selectionRepeats} disabled={disabled} onChange={(selectionRepeats) => onChange({ selectionRepeats })} />
            <NumberField label={t("form.parallel")} help="parallel" value={values.concurrency} disabled={disabled} onChange={(concurrency) => onChange({ concurrency })} />
          </div>
          <label className="check">
            <input type="checkbox" checked={values.slowUpdate} disabled={disabled} onChange={(event) => onChange({ slowUpdate: event.target.checked })} />
            <HelpLabel text={t("form.slowUpdate")} topic="slowUpdate" />
          </label>
          <fieldset className="choice" disabled={disabled}>
            <legend><HelpLabel text={t("form.timeouts")} topic="timeouts" /></legend>
            <div className="grid">
              <NumberField label={t("form.attemptMinutes")} value={values.attemptTimeoutMin} onChange={(attemptTimeoutMin) => onChange({ attemptTimeoutMin })} />
              <NumberField label={t("form.verifySeconds")} value={values.verifyTimeoutSec} onChange={(verifyTimeoutSec) => onChange({ verifyTimeoutSec })} />
            </div>
          </fieldset>
        </>
      ) : null}
      {!values.budget.unlimited ? (
        <NumberField label={t("form.learningRate")} help="learningRate" value={values.learningRate} disabled={disabled} onChange={(learningRate) => onChange({ learningRate })} />
      ) : null}
      <BudgetFields budget={values.budget} runBudget={values.runBudget} disabled={disabled} onChange={onChange} />
    </>
  );
}
