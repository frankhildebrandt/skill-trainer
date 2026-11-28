import type { TrainingDefaults } from "@shared/types";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";
import { TrainingFields } from "./TrainingFields";

/** "Training defaults": the values every tab uses unless its "Advanced" section deviates. */
export function DefaultsSection({ defaults, onChange }: {
  defaults: TrainingDefaults;
  onChange: (defaults: TrainingDefaults) => void;
}) {
  const { t } = useI18n();
  return (
    <>
      <h2 className="settings-heading"><HelpLabel text={t("settings.defaults")} topic="trainingDefaults" /></h2>
      <p className="quiet">{t("settings.defaultsIntro")}</p>
      <TrainingFields values={defaults} fineTune disabled={false} onChange={(patch) => onChange({ ...defaults, ...patch })} />
    </>
  );
}
