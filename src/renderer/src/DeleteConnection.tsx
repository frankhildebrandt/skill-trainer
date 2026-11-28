import { useState } from "react";
import type { Connection } from "@shared/types";
import { connectionLabel } from "./connection-label";
import type { ConnectionUser } from "./connection-usage";
import { useI18n } from "./i18n";

const ROLE_LABELS = { target: "form.targetModel", optimizer: "form.optimizer" } as const;

/**
 * Deleting a connection in two steps. The confirmation names the open tabs whose roles use the
 * connection and the replacement they move to. The last connection cannot be deleted.
 */
export function DeleteConnection({ connection, others, users, onDelete }: {
  connection: Connection;
  /** Every other connection, the possible replacements. */
  others: Connection[];
  users: ConnectionUser[];
  onDelete: (replacementId: string) => void;
}) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const [replacement, setReplacement] = useState(others[0]?.id ?? "");
  const chosen = others.some((item) => item.id === replacement) ? replacement : others[0]?.id ?? "";

  if (others.length === 0) {
    return <button type="button" className="danger" disabled title={t("settings.lastConnection")}>{t("settings.delete")}</button>;
  }
  if (!confirming) {
    return <button type="button" className="danger" onClick={() => setConfirming(true)}>{t("settings.delete")}</button>;
  }
  return (
    <div className="delete-confirm" role="alertdialog" aria-label={t("settings.deleteTitle", { name: connection.name })}>
      <strong>{t("settings.deleteTitle", { name: connection.name })}</strong>
      {users.length === 0 ? <small>{t("settings.deleteUnused")}</small> : <>
        <small>{t("settings.deleteUsed")}</small>
        <ul>
          {users.map((user) => <li key={user.id}>{user.label} · {user.roles.map((role) => t(ROLE_LABELS[role])).join(", ")}</li>)}
        </ul>
        <label>
          {t("settings.moveTo")}
          <select value={chosen} onChange={(event) => setReplacement(event.target.value)}>
            {others.map((item) => <option key={item.id} value={item.id}>{connectionLabel(item, t)}</option>)}
          </select>
          <small>{t("settings.moveHint")}</small>
        </label>
      </>}
      <div className="row">
        <button type="button" className="danger" onClick={() => onDelete(chosen)}>{users.length === 0 ? t("settings.delete") : t("settings.deleteAndMove")}</button>
        <button type="button" className="ghost" onClick={() => setConfirming(false)}>{t("settings.cancel")}</button>
      </div>
    </div>
  );
}
