import { useState } from "react";
import { isSignInProvider, type ProviderKind } from "@shared/provider";
import { providerEntries } from "@shared/provider-menu";
import type { Connection } from "@shared/types";
import { ConnectionCard, type SignInState } from "./ConnectionCard";
import type { ConnectionUser } from "./connection-usage";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";
import type { ProviderAccounts } from "./useProviderCatalogs";

const PROVIDER_ENTRIES = providerEntries();

/**
 * "Providers & sign-in": every connection as a card, and adding a new one from a provider's
 * preset. Sign-in providers show their account from the shared account state.
 */
export function ConnectionsSection({ connections, accounts, busy, focus, usersOf, onChange, onAdd, onDelete }: {
  connections: Connection[];
  accounts: ProviderAccounts;
  /** True while a training runs; sign-ins wait until it ends. */
  busy: boolean;
  focus: string | null;
  usersOf: (connectionId: string) => ConnectionUser[];
  onChange: (connection: Connection) => void;
  onAdd: (kind: ProviderKind) => void;
  onDelete: (id: string, replacementId: string) => void;
}) {
  const { t } = useI18n();
  const [newKind, setNewKind] = useState<ProviderKind>(PROVIDER_ENTRIES[0].kinds[0]);

  /** The account state and login of a sign-in connection; null for key-based ones. */
  function signInOf(connection: Connection): SignInState | null {
    const { kind } = connection;
    if (!isSignInProvider(kind)) return null;
    return {
      auth: accounts.authByProvider[kind],
      loggingIn: accounts.loggingInFor === kind,
      loginDisabled: busy || accounts.loggingInFor !== null,
      onLogin: () => void accounts.login(kind),
    };
  }

  return (
    <>
      <h2 className="settings-heading"><HelpLabel text={t("settings.providers")} topic="connections" /></h2>
      <p className="quiet">{t("settings.providersIntro")}</p>
      <div className="connection-add">
        <label>
          {t("settings.newKind")}
          <select value={newKind} onChange={(event) => setNewKind(event.target.value as ProviderKind)}>
            {PROVIDER_ENTRIES.map((entry) => <option key={entry.id} value={entry.kinds[0]}>{entry.labelKey ? t(entry.labelKey) : entry.label}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => onAdd(newKind)}>{t("settings.add")}</button>
      </div>
      {connections.map((connection) => (
        <ConnectionCard
          key={connection.id}
          connection={connection}
          others={connections.filter((item) => item.id !== connection.id)}
          users={usersOf(connection.id)}
          signIn={signInOf(connection)}
          focused={focus === connection.id}
          onChange={onChange}
          onDelete={(replacementId) => onDelete(connection.id, replacementId)}
        />
      ))}
    </>
  );
}
