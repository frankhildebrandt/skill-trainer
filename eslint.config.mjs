import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

/**
 * Lints the app sources with the recommended JS and typescript-eslint rules.
 * React hooks use the classic rule pair only: the React Compiler rules of
 * eslint-plugin-react-hooks 7 assume the compiler, which this app does not use.
 * Codex JSON-RPC payloads and test doubles stay `any` until the protocol is typed.
 */
export default defineConfig([
  globalIgnores(["out/", "dist/", "release/", "docs/", ".tmp-tests/"]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["src/renderer/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    files: ["**/*.test.ts", "src/trainer/codex-client.ts", "src/trainer/codex-turn.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
]);
