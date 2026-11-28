import type { Connection } from "@shared/types";
import { connectionLabel } from "./connection-label";
import { HelpLabel } from "./FieldHelp";
import { useI18n } from "./i18n";
import { ModelField } from "./ModelField";
import type { RoleCatalog } from "./role-catalog";
import type { RoleName } from "./role-form";

/** Whether the optimizer can follow the target model's connection, and whether it does. */
export interface FollowOption {
  following: boolean;
  /** The target model's connection, shown in the "same as target" option. */
  target: Connection;
}

const SAME_AS_TARGET = "same-as-target";

const ROLE_TEXT = {
  target: { label: "form.targetModel", help: "targetModel", connectionHelp: "targetProvider" },
  optimizer: { label: "form.optimizer", help: "optimizer", connectionHelp: "optimizerProvider" },
} as const;

/**
 * One role of a training tab: a connection from the app-wide list and a model from that
 * connection's catalog. Connection details live on the settings page, which "Edit connection"
 * opens. With a follow option the optimizer can use the target model's connection, which the
 * list then offers only as "same as target".
 */
export function RoleFields({ role, connections, connection, catalog, model, follow, disabled, onConnectionSelect, onFollowTarget, onEditConnection, onModelChange }: {
  role: RoleName;
  connections: Connection[];
  connection: Connection;
  catalog: RoleCatalog;
  model: string;
  follow?: FollowOption;
  disabled: boolean;
  onConnectionSelect: (connectionId: string) => void;
  onFollowTarget: () => void;
  onEditConnection: (connectionId: string) => void;
  onModelChange: (model: string) => void;
}) {
  const { t } = useI18n();
  const text = ROLE_TEXT[role];
  const following = follow?.following ?? false;
  const choices = follow ? connections.filter((item) => item.id !== follow.target.id) : connections;

  function select(value: string) {
    if (value === SAME_AS_TARGET) onFollowTarget();
    else onConnectionSelect(value);
  }

  return (
    <fieldset className="choice role" disabled={disabled}>
      <legend><HelpLabel text={t(text.label)} topic={text.help} /></legend>
      <div className="field">
        <div className="field-head">
          <HelpLabel text={t("form.connection")} topic={text.connectionHelp} />
          <button type="button" className="link" onClick={() => onEditConnection(connection.id)}>{t("form.editConnection")}</button>
        </div>
        <select aria-label={t("form.connection")} value={following ? SAME_AS_TARGET : connection.id} onChange={(event) => select(event.target.value)}>
          {follow ? <option value={SAME_AS_TARGET}>{t("form.sameAsTarget", { provider: connectionLabel(follow.target, t) })}</option> : null}
          {choices.map((item) => <option key={item.id} value={item.id}>{connectionLabel(item, t)}</option>)}
        </select>
      </div>
      <ModelField custom={catalog.custom} label={t("form.model")} models={catalog.models} value={model} disabled={disabled} onChange={onModelChange} />
      {catalog.custom ? <small>{t("provider.modelHint")}</small> : null}
      {catalog.error ? <small role="status">{catalog.custom ? t("provider.listError", { reason: catalog.error }) : catalog.error}</small> : null}
    </fieldset>
  );
}
