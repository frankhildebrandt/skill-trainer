import { describeProvider, type ProviderKind } from "@shared/provider";
import { entryOf } from "@shared/provider-menu";
import type { DocsLink } from "@shared/docs-links";
import type { Translate, TranslationKey } from "@shared/i18n";
import type { Connection } from "@shared/types";
import { DocsAnchor } from "./DocsAnchor";
import { useI18n } from "./i18n";
import type { RoleCatalog } from "./role-catalog";

/**
 * What a role's own connection needs below its provider select: the sign-in choice of a
 * provider family, the setup note, and the endpoint fields of key-based providers. Endpoint
 * edits change the app-wide connection, which other roles and tabs may share.
 */
export function ConnectionFields({ connection, catalog, disabled, onProviderChange, onConnectionChange }: {
  connection: Connection;
  catalog: RoleCatalog;
  disabled: boolean;
  onProviderChange: (kind: ProviderKind) => void;
  onConnectionChange: (connection: Connection) => void;
}) {
  const { t } = useI18n();
  const descriptor = describeProvider(connection.kind);
  const entry = entryOf(connection.kind);
  const notes = <ProviderNotes hintKey={descriptor.setupHintKey} docs={descriptor.setupDocs} error={catalog.custom ? "" : catalog.error} />;
  return <>
    {entry.choiceKey ? <label>
      {t(entry.choiceKey)}
      <select value={connection.kind} disabled={disabled} onChange={(event) => onProviderChange(event.target.value as ProviderKind)}>
        {entry.kinds.map((kind) => <option key={kind} value={kind}>{choiceName(kind, t)}</option>)}
      </select>
      {notes}
    </label> : notes}
    {catalog.custom ? <>
      {descriptor.needsBaseUrl ? <label>{t("provider.url")}
        <input type="url" required value={connection.baseUrl} disabled={disabled} onChange={(event) => onConnectionChange({ ...connection, baseUrl: event.target.value })} />
      </label> : null}
      <label>{t("provider.keyEnv")}
        <input value={connection.apiKeyEnv} disabled={disabled} placeholder={descriptor.apiKeyEnv || "OPENAI_API_KEY"} onChange={(event) => onConnectionChange({ ...connection, apiKeyEnv: event.target.value })} />
        <small>{t("provider.keyHint")}</small>
      </label>
      <small>{t("provider.modelHint")}</small>
      {catalog.error ? <p role="status">{t("provider.listError", { reason: catalog.error })}</p> : null}
    </> : null}
  </>;
}

/** The sign-in option label of a provider inside a vendor entry. */
function choiceName(kind: ProviderKind, t: Translate): string {
  const { choiceKey, label } = describeProvider(kind);
  return choiceKey ? t(choiceKey) : label;
}

/** The provider's setup note, as a notice with a documentation link when it has one, and a catalog error. */
function ProviderNotes({ hintKey, docs, error }: { hintKey?: TranslationKey; docs?: DocsLink; error: string }) {
  const { t } = useI18n();
  return <>
    {hintKey && docs ? <small className="provider-notice">
      {t(hintKey)} <DocsAnchor link={docs}>{t("help.learnMore")}</DocsAnchor>
    </small> : hintKey ? <small>{t(hintKey)}</small> : null}
    {error ? <small role="status">{error}</small> : null}
  </>;
}
