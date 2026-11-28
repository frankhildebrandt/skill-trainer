import { useEffect, useRef, useState } from "react";
import { describeProvider, SIGN_IN_PROVIDERS, type SignInProviderKind } from "@shared/provider";
import type { AuthStatus, ModelOption, TrainerApi } from "@shared/types";
import { messageOf } from "./format";

export type ProviderCatalogs = Record<SignInProviderKind, { models: ModelOption[]; error?: string }>;

export interface ProviderAccounts {
  authByProvider: Record<SignInProviderKind, AuthStatus | null>;
  catalogs: ProviderCatalogs;
  /** The provider whose browser login is open, if any. */
  loggingInFor: SignInProviderKind | null;
  login: (provider: SignInProviderKind) => Promise<void>;
}

/**
 * Account state and model catalogs of the sign-in providers, shared by all training tabs.
 * Both load once at start and again after a login. A generation counter per provider drops
 * replies that a newer request has overtaken.
 */
export function useProviderCatalogs(api: TrainerApi | undefined): ProviderAccounts {
  const [loggingInFor, setLoggingInFor] = useState<SignInProviderKind | null>(null);
  const [authByProvider, setAuthByProvider] = useState<Record<SignInProviderKind, AuthStatus | null>>(() => perSignInProvider(() => null));
  const [catalogs, setCatalogs] = useState<ProviderCatalogs>(initialCatalogs);
  const generations = useRef<Record<SignInProviderKind, number>>(perSignInProvider(() => 0));

  useEffect(() => {
    if (!api) return;
    let cancelled = false;
    for (const provider of SIGN_IN_PROVIDERS) {
      const generation = ++generations.current[provider];
      const current = () => !cancelled && generation === generations.current[provider];
      void api.authStatus({ kind: provider }).then((status) => {
        if (current()) setAuthByProvider((prev) => ({ ...prev, [provider]: status }));
      }).catch((error: unknown) => {
        if (current()) setAuthByProvider((prev) => ({ ...prev, [provider]: authError(error) }));
      });
      void api.listModels({ kind: provider }).then((result) => {
        if (current()) setCatalogs((prev) => ({ ...prev, [provider]: result }));
      }).catch((error: unknown) => {
        if (current()) setCatalogs((prev) => ({ ...prev, [provider]: { models: [], error: messageOf(error) } }));
      });
    }
    return () => {
      cancelled = true;
    };
  }, [api]);

  async function login(selected: SignInProviderKind) {
    if (!api) return;
    const generation = ++generations.current[selected];
    setLoggingInFor(selected);
    try {
      const next = await api.authLogin({ kind: selected });
      if (generation !== generations.current[selected]) return;
      setAuthByProvider((prev) => ({ ...prev, [selected]: next }));
      const listed = await api.listModels({ kind: selected });
      if (generation === generations.current[selected]) setCatalogs((prev) => ({ ...prev, [selected]: listed }));
    } catch (err) {
      if (generation === generations.current[selected]) setAuthByProvider((prev) => ({ ...prev, [selected]: authError(err) }));
    } finally {
      setLoggingInFor(null);
    }
  }

  return { authByProvider, catalogs, loggingInFor, login };
}

/** One value per sign-in provider. */
function perSignInProvider<T>(value: (kind: SignInProviderKind) => T): Record<SignInProviderKind, T> {
  return Object.fromEntries(SIGN_IN_PROVIDERS.map((kind) => [kind, value(kind)])) as Record<SignInProviderKind, T>;
}

/** Catalogs before the first listing: each provider's default model, if it has one. */
function initialCatalogs(): ProviderCatalogs {
  return perSignInProvider((kind) => {
    const fallback = describeProvider(kind).defaultModel;
    return { models: fallback ? [fallback] : [] };
  });
}

/** The auth state shown when reading or signing in failed. */
function authError(error: unknown): AuthStatus {
  return { state: "error", email: null, via: "none", message: messageOf(error) };
}
