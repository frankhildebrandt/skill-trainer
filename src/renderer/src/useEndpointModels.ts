import { useEffect, useState } from "react";
import { describeProvider, type ProviderKind } from "@shared/provider";
import type { ModelOption } from "@shared/types";
import { messageOf } from "./format";

const LIST_DELAY_MS = 400;

/**
 * The model catalog of a key-based provider for the entered endpoint, loaded shortly after the
 * endpoint stops changing. Sign-in providers have shared catalogs, so this stays empty for them.
 */
export function useEndpointModels(kind: ProviderKind, baseUrl: string | undefined, apiKeyEnv: string | undefined): { models: ModelOption[]; error: string } {
  const [models, setModels] = useState<ModelOption[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    setModels([]);
    setError("");
    if (describeProvider(kind).auth !== "apiKeyEnv") return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void window.trainer.listModels({ kind, baseUrl, apiKeyEnv }).then((result) => {
        if (cancelled) return;
        setModels(result.models);
        setError(result.error ?? "");
      }).catch((err: unknown) => {
        if (!cancelled) setError(messageOf(err));
      });
    }, LIST_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [kind, baseUrl, apiKeyEnv]);
  return { models, error };
}
