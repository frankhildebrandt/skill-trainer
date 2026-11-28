import { useEffect, useRef } from "react";
import { switchKind } from "@shared/connection";
import { isSignInProvider } from "@shared/provider";
import type { AuthStatus, Connection } from "@shared/types";
import { ConnectionFields } from "./ConnectionFields";
import { ConnectionTestResult } from "./ConnectionTestResult";
import { providerName } from "./connection-label";
import type { ConnectionUser } from "./connection-usage";
import { DeleteConnection } from "./DeleteConnection";
import { useI18n } from "./i18n";
import { authLabel } from "./labels";
import { ProviderNotes } from "./ProviderNotes";
import { useConnectionTest } from "./useConnectionTest";

/** The account of a sign-in provider as the settings page shows it, with its login. */
export interface SignInState {
  auth: AuthStatus | null;
  loggingIn: boolean;
  loginDisabled: boolean;
  onLogin: () => void;
}

/**
 * One connection on the settings page: its name, billing and setup notes, endpoint fields,
 * the sign-in of account providers, a test of its access and model list, and deleting it.
 * The focused card scrolls into view, for "Edit connection" in a training tab.
 */
export function ConnectionCard({ connection, others, users, signIn, focused, onChange, onDelete }: {
  connection: Connection;
  others: Connection[];
  users: ConnectionUser[];
  signIn: SignInState | null;
  focused: boolean;
  onChange: (connection: Connection) => void;
  onDelete: (replacementId: string) => void;
}) {
  const { t } = useI18n();
  const card = useRef<HTMLElement>(null);
  const test = useConnectionTest(connection);

  useEffect(() => {
    if (focused) card.current?.scrollIntoView({ block: "nearest" });
  }, [focused]);

  return (
    <section ref={card} className={focused ? "connection-card focused" : "connection-card"} aria-label={connection.name}>
      <div className="connection-head">
        <label>
          {t("settings.name")}
          <input value={connection.name} required onChange={(event) => onChange({ ...connection, name: event.target.value })} />
        </label>
        <span className="connection-kind">{providerName(connection.kind, t)}</span>
      </div>
      <ProviderNotes kind={connection.kind} />
      <ConnectionFields connection={connection} onKindChange={(kind) => onChange(switchKind(connection, kind))} onChange={onChange} />
      {signIn && isSignInProvider(connection.kind) ? (
        <div className="connection-status">
          <span className={signIn.auth?.state === "logged-in" ? "pill ok" : signIn.auth?.state === "error" ? "pill bad" : "pill"}>
            <span className="pill-dot" aria-hidden="true" />
            {signIn.loggingIn ? t("app.browserOpen") : authLabel(signIn.auth, t)}
          </span>
          <button type="button" onClick={signIn.onLogin} disabled={signIn.loginDisabled}>{t("app.login")}</button>
        </div>
      ) : null}
      <div className="connection-actions">
        <button type="button" onClick={test.run} disabled={test.result.state === "testing"}>
          {test.result.state === "testing" ? t("settings.testing") : t("settings.test")}
        </button>
        <DeleteConnection connection={connection} others={others} users={users} onDelete={onDelete} />
      </div>
      <ConnectionTestResult result={test.result} />
    </section>
  );
}
