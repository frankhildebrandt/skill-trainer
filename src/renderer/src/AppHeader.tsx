import type { ReactNode } from "react";
import { LANGUAGE_NAMES, SUPPORTED_LOCALES, type Locale } from "@shared/i18n";
import { useI18n } from "./i18n";
import { BrandMark } from "./icons";

/** The window's title bar: brand, the training tabs, language select, running count and account. */
export function AppHeader({ runningCount, tabs, account }: { runningCount: number; tabs: ReactNode; account: ReactNode }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <header className="titlebar">
      <div className="brand">
        <BrandMark />
        <h1>Skill Trainer</h1>
      </div>
      {tabs}
      <div className="titlebar-end">
        <select
          className="language-select"
          aria-label={t("app.language")}
          title={t("app.language")}
          value={locale}
          onChange={(event) => setLocale(event.target.value as Locale)}
        >
          {SUPPORTED_LOCALES.map((language) => (
            <option key={language} value={language} lang={language}>{LANGUAGE_NAMES[language]}</option>
          ))}
        </select>
        <div className="status" aria-live="polite">
          {runningCount > 0 ? (
            <span className="status-pill live">
              <span className="pulse" aria-hidden="true" />
              <span className="status-pill-num">{runningCount}</span>
              {t(runningCount === 1 ? "app.oneTrainingRunning" : "app.trainingsRunning")}
            </span>
          ) : null}
        </div>
        {account}
      </div>
      {runningCount > 0 ? <div className="beam" aria-hidden="true" /> : null}
    </header>
  );
}
