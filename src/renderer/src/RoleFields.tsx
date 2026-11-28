import type { ProviderKind } from "@shared/provider";
import { entryOf, providerEntries, type ProviderEntry } from "@shared/provider-menu";
import type { Translate } from "@shared/i18n";
import type { Connection } from "@shared/types";
import { ConnectionFields } from "./ConnectionFields";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";
import { ModelField } from "./ModelField";
import type { RoleCatalog } from "./role-catalog";
import type { RoleName } from "./role-form";

/** Whether the optimizer can follow the target model's connection, and whether it does. */
export interface FollowOption {
  following: boolean;
  /** Name of the target model's connection, shown in the "same as target" option. */
  targetName: string;
}

const PROVIDER_ENTRIES = providerEntries();
const SAME_AS_TARGET = "same-as-target";

const ROLE_TEXT = {
  target: { label: "form.targetModel", help: "targetModel", providerHelp: "targetProvider" },
  optimizer: { label: "form.optimizer", help: "optimizer", providerHelp: "optimizerProvider" },
} as const;

/**
 * One role of a training tab: its provider, the connection fields of that provider and its
 * model from that provider's catalog. With a follow option the optimizer can use the target
 * model's connection; it then shows no connection fields of its own.
 */
export function RoleFields({ role, connection, catalog, model, follow, disabled, onProviderChange, onFollowTarget, onConnectionChange, onModelChange }: {
  role: RoleName;
  connection: Connection;
  catalog: RoleCatalog;
  model: string;
  follow?: FollowOption;
  disabled: boolean;
  onProviderChange: (kind: ProviderKind) => void;
  onFollowTarget: () => void;
  onConnectionChange: (connection: Connection) => void;
  onModelChange: (model: string) => void;
}) {
  const { t } = useI18n();
  const text = ROLE_TEXT[role];
  const following = follow?.following ?? false;

  function selectProvider(value: string) {
    if (value === SAME_AS_TARGET) onFollowTarget();
    else onProviderChange(selectedEntry(value).kinds[0]);
  }

  return (
    <fieldset className="choice role" disabled={disabled}>
      <legend><HelpLabel text={t(text.label)} topic={text.help} /></legend>
      <label>
        <HelpLabel text={t("form.provider")} topic={text.providerHelp} />
        <select value={following ? SAME_AS_TARGET : entryOf(connection.kind).id} onChange={(event) => selectProvider(event.target.value)}>
          {follow ? <option value={SAME_AS_TARGET}>{t("form.sameAsTarget", { provider: follow.targetName })}</option> : null}
          {PROVIDER_ENTRIES.map((item) => <option key={item.id} value={item.id}>{entryName(item, t)}</option>)}
        </select>
      </label>
      {following ? null : <ConnectionFields connection={connection} catalog={catalog} disabled={disabled} onProviderChange={onProviderChange} onConnectionChange={onConnectionChange} />}
      <ModelField custom={catalog.custom} label={t("form.model")} models={catalog.models} value={model} disabled={disabled} onChange={onModelChange} />
    </fieldset>
  );
}

/** The provider select entry with this option value. */
function selectedEntry(id: string): ProviderEntry {
  return PROVIDER_ENTRIES.find((item) => item.id === id) ?? PROVIDER_ENTRIES[0];
}

/** The select label of an entry: a localized name for generic entries, else the product name. */
function entryName(entry: ProviderEntry, t: Translate): string {
  return entry.labelKey ? t(entry.labelKey) : entry.label;
}
