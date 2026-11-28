import type { AuthStatus } from "@shared/types";
import { useI18n } from "./i18n";
import { authLabel } from "./labels";
import type { ConnectionTestResult as Result } from "./useConnectionTest";

/** The outcome of a connection test: access state and model count, plus why the list failed. */
export function ConnectionTestResult({ result }: { result: Result }) {
  const { t } = useI18n();
  if (result.state !== "done") return null;
  const ok = result.auth.state === "logged-in" && result.models > 0 && !result.error;
  const models = result.models > 0 ? t("settings.models", { count: result.models }) : t("settings.noModels");
  return (
    <div className={ok ? "connection-test ok" : "connection-test bad"} role="status">
      <span>{needsNoKey(result.auth) ? models : `${authLabel(result.auth, t)} · ${models}`}</span>
      {result.error ? <small>{t("provider.listError", { reason: result.error })}</small> : null}
    </div>
  );
}

/** True for a key-based connection without a key variable, such as a local server. */
function needsNoKey(auth: AuthStatus): boolean {
  return auth.state === "logged-in" && auth.via === "none" && !auth.email;
}
