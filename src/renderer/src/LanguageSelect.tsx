import { LANGUAGE_NAMES, SUPPORTED_LOCALES, type Locale } from "@shared/i18n";
import { useI18n } from "./i18n";

/** The UI language select; the choice applies to every window at once. */
export function LanguageSelect({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <select
      className={className}
      aria-label={t("app.language")}
      title={t("app.language")}
      value={locale}
      onChange={(event) => setLocale(event.target.value as Locale)}
    >
      {SUPPORTED_LOCALES.map((language) => (
        <option key={language} value={language} lang={language}>{LANGUAGE_NAMES[language]}</option>
      ))}
    </select>
  );
}
