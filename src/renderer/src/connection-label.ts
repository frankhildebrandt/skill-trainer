import type { Translate } from "@shared/i18n";
import { describeProvider, type ProviderKind } from "@shared/provider";
import type { Connection } from "@shared/types";

/** The provider's name as the app shows it: localized for generic entries, else the product name. */
export function providerName(kind: ProviderKind, t: Translate): string {
  const { label, labelKey } = describeProvider(kind);
  return labelKey ? t(labelKey) : label;
}

/** A connection in a select: its name, followed by the provider when the name does not say it. */
export function connectionLabel(connection: Connection, t: Translate): string {
  const provider = providerName(connection.kind, t);
  const named = connection.name !== describeProvider(connection.kind).label && connection.name !== provider;
  return named ? `${connection.name} · ${provider}` : connection.name;
}
