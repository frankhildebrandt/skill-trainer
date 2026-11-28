import { describeProvider, type ProviderKind } from "@shared/provider";
import { entryOf } from "@shared/provider-menu";
import type { Translate } from "@shared/i18n";
import type { Connection } from "@shared/types";
import { useI18n } from "./i18n";

/**
 * The editable details of a connection: the sign-in choice of a provider family and the
 * endpoint fields of key-based providers. Edits change the app-wide connection, which roles in
 * every tab may use.
 */
export function ConnectionFields({ connection, onKindChange, onChange }: {
  connection: Connection;
  onKindChange: (kind: ProviderKind) => void;
  onChange: (connection: Connection) => void;
}) {
  const { t } = useI18n();
  const descriptor = describeProvider(connection.kind);
  const entry = entryOf(connection.kind);
  return <>
    {entry.choiceKey ? <label>
      {t(entry.choiceKey)}
      <select value={connection.kind} onChange={(event) => onKindChange(event.target.value as ProviderKind)}>
        {entry.kinds.map((kind) => <option key={kind} value={kind}>{choiceName(kind, t)}</option>)}
      </select>
    </label> : null}
    {descriptor.auth === "apiKeyEnv" ? <>
      {descriptor.needsBaseUrl ? <label>{t("provider.url")}
        <input type="url" required value={connection.baseUrl} onChange={(event) => onChange({ ...connection, baseUrl: event.target.value })} />
      </label> : null}
      <label>{t("provider.keyEnv")}
        <input value={connection.apiKeyEnv} placeholder={descriptor.apiKeyEnv || "OPENAI_API_KEY"} onChange={(event) => onChange({ ...connection, apiKeyEnv: event.target.value })} />
        <small>{t("provider.keyHint")}</small>
      </label>
    </> : null}
  </>;
}

/** The sign-in option label of a provider inside a vendor entry. */
function choiceName(kind: ProviderKind, t: Translate): string {
  const { choiceKey, label } = describeProvider(kind);
  return choiceKey ? t(choiceKey) : label;
}
