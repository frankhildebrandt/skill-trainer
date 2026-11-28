import { FIELD_HELP, helpTextKey, type HelpTopic } from "@shared/field-help";
import { DocsAnchor } from "./DocsAnchor";
import { useI18n } from "./i18n";

/** A field label followed by its help mark, kept on one line inside column labels. */
export function HelpLabel({ text, topic }: { text: string; topic: HelpTopic }) {
  return (
    <span className="help-label">
      {text}
      <FieldHelp topic={topic} />
    </span>
  );
}

/** A "?" mark whose tooltip explains a field; a click opens the matching documentation. */
export function FieldHelp({ topic }: { topic: HelpTopic }) {
  const { t } = useI18n();
  const text = t(helpTextKey(topic));
  const more = t("help.learnMore");
  return (
    <DocsAnchor link={FIELD_HELP[topic]} className="field-help" title={`${text}\n${more} ↗`} label={`${text} ${more}`}>
      ?
    </DocsAnchor>
  );
}
