import { useI18n } from "./i18n";
import { LanguageSelect } from "./LanguageSelect";

/** "General": the UI language, also offered in the title bar. */
export function GeneralSection() {
  const { t } = useI18n();
  return (
    <>
      <h2 className="settings-heading">{t("settings.general")}</h2>
      <label>
        {t("app.language")}
        <LanguageSelect />
        <small>{t("settings.languageHint")}</small>
      </label>
    </>
  );
}
