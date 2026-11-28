import { listCodexModels, loginCodex, readCodexAuth } from "../codex-account";
import { deriveFieldsWithCodex, executeWithCodex, proposeWithCodex } from "../codex-runner";
import type { InferenceProvider } from "./types";

/** The locally installed Codex App Server, signed in with a ChatGPT account. */
export const codexProvider: InferenceProvider = {
  execute: executeWithCodex,
  propose: proposeWithCodex,
  deriveFields: deriveFieldsWithCodex,
  authStatus: readCodexAuth,
  login: loginCodex,
  listModels: listCodexModels,
};
