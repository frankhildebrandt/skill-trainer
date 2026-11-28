import { DEFAULT_RUN_BUDGET } from "@shared/budget";
import type { OptimizerBudget, TrainingDefaults } from "@shared/types";
import { HelpLabel } from "./FieldHelp";
import { NumberField } from "./NumberField";
import { useI18n } from "./i18n";

/** Optimizer edit budget and run budget fields; both can be lifted. Changes arrive as a patch. */
export function BudgetFields({ budget, runBudget, disabled, onChange }: {
  budget: OptimizerBudget;
  runBudget: number | null;
  disabled: boolean;
  onChange: (patch: Pick<Partial<TrainingDefaults>, "budget" | "runBudget">) => void;
}) {
  const { t } = useI18n();
  function setBudget(patch: Partial<OptimizerBudget>) {
    onChange({ budget: { ...budget, ...patch } });
  }
  return (
    <fieldset className="choice" disabled={disabled}>
      <legend>{t("form.budgets")}</legend>
      <label className="check">
        <input
          type="checkbox"
          checked={budget.unlimited}
          onChange={(event) => setBudget({ unlimited: event.target.checked })}
        />
        <HelpLabel text={t("form.unlimitedEdits")} topic="editBudget" />
      </label>
      <small>{t("form.optimizerHint")}</small>
      {!budget.unlimited ? (
        <div className="grid">
          <NumberField label={t("form.editChars")} help="textEdit" value={budget.maxEditChars} onChange={(maxEditChars) => setBudget({ maxEditChars })} />
          <NumberField label={t("form.addedChars")} help="textEdit" value={budget.maxAddedChars} onChange={(maxAddedChars) => setBudget({ maxAddedChars })} />
          <NumberField label={t("form.fileEdits")} help="fileOperation" value={budget.maxFileEdits} onChange={(maxFileEdits) => setBudget({ maxFileEdits })} />
          <NumberField label={t("form.fileChars")} help="fileOperation" value={budget.maxFileChars} onChange={(maxFileChars) => setBudget({ maxFileChars })} />
        </div>
      ) : (
        <small>{t("form.unlimitedHint")}</small>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={runBudget === null}
          onChange={(event) => onChange({ runBudget: event.target.checked ? null : DEFAULT_RUN_BUDGET })}
        />
        <HelpLabel text={t("form.unlimitedRuns")} topic="runBudget" />
      </label>
      {runBudget !== null ? (
        <NumberField label={t("form.maxRuns")} help="runBudget" value={runBudget} onChange={(value) => onChange({ runBudget: value })} />
      ) : null}
      <small>{t("form.limitsHint")}</small>
    </fieldset>
  );
}
