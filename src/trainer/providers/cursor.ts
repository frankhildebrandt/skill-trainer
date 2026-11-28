import { listCursorModels, loginCursor, readCursorAuth } from "../cursor-account";
import { deriveSkillFields, executeAgent, proposeWithCursor } from "../cursor-runner";
import type { InferenceProvider } from "./types";

/** Cursor SDK agents for target runs, the optimizer and skill analysis. */
export const cursorProvider: InferenceProvider = {
  execute: executeAgent,
  propose: proposeWithCursor,
  deriveFields: deriveSkillFields,
  authStatus: readCursorAuth,
  login: async (openBrowser) => {
    await loginCursor(openBrowser);
    return undefined;
  },
  listModels: listCursorModels,
};
