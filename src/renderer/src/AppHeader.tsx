import type { ReactNode } from "react";
import { useI18n } from "./i18n";
import { BrandMark, GearIcon } from "./icons";
import { LanguageSelect } from "./LanguageSelect";

/** The window's title bar: brand, the training tabs, language select, settings, running count and account. */
export function AppHeader({ runningCount, tabs, account, settingsOpen, onToggleSettings }: {
  runningCount: number;
  tabs: ReactNode;
  account: ReactNode;
  settingsOpen: boolean;
  onToggleSettings: () => void;
}) {
  const { t } = useI18n();
  return (
    <header className="titlebar">
      <div className="brand">
        <BrandMark />
        <h1>Skill Trainer</h1>
      </div>
      {tabs}
      <div className="titlebar-end">
        <LanguageSelect className="language-select" />
        <button
          type="button"
          className={settingsOpen ? "settings-toggle on" : "settings-toggle"}
          aria-label={t("settings.open")}
          aria-pressed={settingsOpen}
          title={t("settings.open")}
          onClick={onToggleSettings}
        >
          <GearIcon />
        </button>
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
