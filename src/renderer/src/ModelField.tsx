import { useId } from "react";
import type { ModelOption } from "@shared/types";
import { useI18n } from "./i18n";

/** A model select for sign-in providers, or a free model ID input with suggestions for key-based ones. */
export function ModelField({ label, models, value, disabled, onChange, custom }: {
  custom: boolean;
  label: string;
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
      {label}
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
