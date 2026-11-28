import { describeProvider, isSignInProvider, type ProviderKind } from "@shared/provider";
import type { AuthStatus } from "@shared/types";
import { useI18n } from "./i18n";
import { authLabel } from "./labels";

/**
 * The active tab's provider in the title bar. Sign-in providers also show their account state
 * and a login button; key-based providers show only their name.
 */
export function AuthPill({
  kind,
  auth,
  loggingIn,
  loginDisabled,
  onLogin,
}: {
  kind: ProviderKind;
  auth: AuthStatus | null;
  loggingIn: boolean;
  loginDisabled: boolean;
  onLogin: () => void;
}) {
  const { t } = useI18n();
  const label = describeProvider(kind).label;
  const signIn = isSignInProvider(kind);
  const state = signIn ? ` · ${loggingIn ? t("app.browserOpen") : authLabel(auth, t)}` : "";
  const tone = auth?.state === "logged-in" ? "pill ok" : auth?.state === "error" ? "pill bad" : "pill";
  return (
    <div className="auth">
      <span className={tone} title={`${label}${state}`}>
        <span className="pill-dot" aria-hidden="true" />
        {label}{state}
      </span>
      {signIn ? <button type="button" className="ghost" onClick={onLogin} disabled={loginDisabled} title={label}>
        {t("app.login")}
      </button> : null}
    </div>
  );
}
