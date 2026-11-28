import type { ProviderKind } from "@shared/provider";
import type { Connection, TrainingDefaults } from "@shared/types";
import { ConnectionsSection } from "./ConnectionsSection";
import type { ConnectionUser } from "./connection-usage";
import { DefaultsSection } from "./DefaultsSection";
import { GeneralSection } from "./GeneralSection";
import { useI18n } from "./i18n";
import { GearIcon } from "./icons";
import type { ProviderAccounts } from "./useProviderCatalogs";

/** The sections of the settings page, in the order of its navigation. */
export const SETTINGS_SECTIONS = ["providers", "defaults", "general"] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

const SECTION_LABELS = { providers: "settings.providers", defaults: "settings.defaults", general: "settings.general" } as const;

/**
 * The settings page of the window, opened from the title bar or the app menu. It covers the
 * training tabs while open and edits what all of them share: the provider connections, the
 * training defaults and the UI language. Every change applies at once and is saved.
 */
export function SettingsView({ active, section, focus, connections, defaults, accounts, busy, usersOf, onSection, onClose, onConnectionChange, onAddConnection, onDeleteConnection, onDefaultsChange }: {
  active: boolean;
  section: SettingsSection;
  /** The connection to scroll to and highlight, after "Edit connection" in a tab. */
  focus: string | null;
  connections: Connection[];
  defaults: TrainingDefaults;
  accounts: ProviderAccounts;
  busy: boolean;
  usersOf: (connectionId: string) => ConnectionUser[];
  onSection: (section: SettingsSection) => void;
  onClose: () => void;
  onConnectionChange: (connection: Connection) => void;
  onAddConnection: (kind: ProviderKind) => void;
  onDeleteConnection: (id: string, replacementId: string) => void;
  onDefaultsChange: (defaults: TrainingDefaults) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="workspace settings-page" hidden={!active}>
      <div className="pane-head">
        <GearIcon />
        <span>{t("settings.title")}</span>
        <button type="button" className="ghost settings-back" onClick={onClose}>{t("settings.back")}</button>
      </div>
      <div className="settings-layout">
        <nav className="settings-nav" aria-label={t("settings.sections")}>
          {SETTINGS_SECTIONS.map((item) => (
            <button key={item} type="button" className={item === section ? "on" : ""} aria-current={item === section ? "page" : undefined} onClick={() => onSection(item)}>
              {t(SECTION_LABELS[item])}
            </button>
          ))}
        </nav>
        <div className="sheet">
          <div className="column settings-column">
            {section === "providers" ? (
              <ConnectionsSection
                connections={connections}
                accounts={accounts}
                busy={busy}
                focus={focus}
                usersOf={usersOf}
                onChange={onConnectionChange}
                onAdd={onAddConnection}
                onDelete={onDeleteConnection}
              />
            ) : null}
            {section === "defaults" ? <DefaultsSection defaults={defaults} onChange={onDefaultsChange} /> : null}
            {section === "general" ? <GeneralSection /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
