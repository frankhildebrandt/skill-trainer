import { connectionFor } from "@shared/connection";
import { isSignInProvider } from "@shared/provider";
import type { Connection, TabAssignment } from "@shared/types";
import { AuthPill } from "./AuthPill";
import { useI18n } from "./i18n";
import { fineTunes, titleBarConnections } from "./role-form";
import type { ProviderAccounts } from "./useProviderCatalogs";

const ROLE_LABELS = { target: "form.targetModel", optimizer: "form.optimizer" } as const;

/**
 * The providers of the active tab's roles in the title bar, each with its account state.
 * Roles on different providers show one pill each, named after the role.
 */
export function TitleBarAccounts({ form, connections, accounts, busy }: {
  form: TabAssignment | undefined;
  connections: Connection[];
  accounts: ProviderAccounts;
  busy: boolean;
}) {
  const { t } = useI18n();
  const target = connectionFor(connections, form?.target.connectionId ?? "");
  const optimizer = connectionFor(connections, form?.optimizer.connectionId ?? "");
  const shown = titleBarConnections(target, optimizer, form ? fineTunes(form) : true);
  return <>
    {shown.map(({ role, connection }) => {
      const signIn = isSignInProvider(connection.kind) ? connection.kind : null;
      return <AuthPill
        key={role ?? "shared"}
        role={role ? t(ROLE_LABELS[role]) : undefined}
        kind={connection.kind}
        auth={signIn ? accounts.authByProvider[signIn] : null}
        loggingIn={accounts.loggingInFor !== null && accounts.loggingInFor === signIn}
        loginDisabled={busy || accounts.loggingInFor !== null}
        onLogin={() => {
          if (signIn) void accounts.login(signIn);
        }}
      />;
    })}
  </>;
}
