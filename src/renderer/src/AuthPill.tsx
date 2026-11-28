import { describeProvider, isSignInProvider, type ProviderKind } from "@shared/provider";
import type { AuthStatus } from "@shared/types";
import { useI18n } from "./i18n";
import { authLabel } from "./labels";

/**
 * A provider of the active tab in the title bar, prefixed with its role when the roles use
 * different providers. Sign-in providers also show their account state and a login button;
 * key-based providers show only their name.
 */
export function AuthPill({
  role,
  kind,
  auth,
  loggingIn,
  loginDisabled,
  onLogin,
}: {
  role?: string;
  kind: ProviderKind;
  auth: AuthStatus | null;
  loggingIn: boolean;
  loginDisabled: boolean;
  onLogin: () => void;
}) {
  const { t } = useI18n();
  const name = describeProvider(kind).label;
  const label = role ? t("app.roleProvider", { role, provider: name }) : name;
  const signIn = isSignInProvider(kind);
  const state = signIn ? ` · ${loggingIn ? t("app.browserOpen") : authLabel(auth, t)}` : "";
  const tone = auth?.state === "logged-in" ? "pill ok" : auth?.state === "error" ? "pill bad" : "pill";
  return (
    <div className="auth">
      <span className={tone} title={`${label}${state}`}>
        <span className="pill-dot" aria-hidden="true" />
        {label}{state}
      </span>
      {signIn ? <button type="button" className="ghost" onClick={onLogin} disabled={loginDisabled} title={name}>
        {t("app.login")}
      </button> : null}
    </div>
  );
}
