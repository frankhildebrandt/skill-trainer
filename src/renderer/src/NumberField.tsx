import { useId } from "react";
import type { HelpTopic } from "@shared/field-help";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";

/** A positive integer input with stepper buttons and an optional help mark after its label. */
export function NumberField({
  label,
  help,
  value,
  min = 1,
  disabled,
  onChange,
}: {
  label: string;
  help?: HelpTopic;
  value: number;
  min?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  const { t } = useI18n();
  const id = useId();
  return (
    <div className="num">
      <label htmlFor={id}>{help ? <HelpLabel text={label} topic={help} /> : label}</label>
      <div className="stepper">
        <button
          type="button"
          aria-label={t("form.decrease", { label })}
          disabled={disabled || value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −
        </button>
        <input
          id={id}
          type="number"
          min={min}
          step={1}
          value={value}
          disabled={disabled}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onChange(next);
          }}
        />
        <button
          type="button"
          aria-label={t("form.increase", { label })}
          disabled={disabled}
          onClick={() => onChange(value + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}
