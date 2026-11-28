import { useEffect, useState } from "react";
import type { AuthStatus, Connection } from "@shared/types";
import { messageOf } from "./format";

/** The outcome of testing a connection: its account or key state and how many models it lists. */
export type ConnectionTestResult =
  | { state: "idle" }
  | { state: "testing" }
  | { state: "done"; auth: AuthStatus; models: number; error?: string };

/**
 * Tests a connection on request: reads its sign-in or key state and loads its model list,
 * both through the main process. A result is dropped once the connection's endpoint changes.
 */
export function useConnectionTest(connection: Connection): { result: ConnectionTestResult; run: () => void } {
  const [result, setResult] = useState<ConnectionTestResult>({ state: "idle" });
  const { kind, baseUrl, apiKeyEnv } = connection;

  useEffect(() => {
    setResult({ state: "idle" });
  }, [kind, baseUrl, apiKeyEnv]);

  function run() {
    const provider = { kind, baseUrl, apiKeyEnv };
    setResult({ state: "testing" });
    void Promise.all([window.trainer.authStatus(provider), window.trainer.listModels(provider)])
      .then(([auth, listed]) => setResult({ state: "done", auth, models: listed.models.length, error: listed.error }))
      .catch((error: unknown) => setResult({ state: "done", auth: { state: "error", email: null, via: "none", message: messageOf(error) }, models: 0 }));
  }

  return { result, run };
}
