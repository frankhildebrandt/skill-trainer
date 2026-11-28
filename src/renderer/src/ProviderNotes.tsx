import { BILLING_DOCS, describeProvider, type ProviderKind } from "@shared/provider";
import { DocsAnchor } from "./DocsAnchor";
import { useI18n } from "./i18n";

/**
 * What a provider means for the user before the first run: how it bills, and its setup note,
 * such as why Anthropic runs only with an API key, each with a documentation link.
 */
export function ProviderNotes({ kind }: { kind: ProviderKind }) {
  const { t } = useI18n();
  const { billing, setupHintKey, setupDocs } = describeProvider(kind);
  return <>
    <small className={`billing-note ${billing}`}>
      {t(`settings.billing.${billing}` as const)} <DocsAnchor link={BILLING_DOCS}>{t("help.learnMore")}</DocsAnchor>
    </small>
    {setupHintKey ? <small className="provider-notice">
      {t(setupHintKey)} {setupDocs ? <DocsAnchor link={setupDocs}>{t("help.learnMore")}</DocsAnchor> : null}
    </small> : null}
  </>;
}
