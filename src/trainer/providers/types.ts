import type { Locale, Translate } from "../../shared/i18n";
import type { ActivityUpdate } from "../../shared/run-log";
import type { AuthStatus, ModelOption, SkillFile } from "../../shared/types";
import type { TokenUsage } from "../../shared/usage";
import type { AgentTrace, ExecuteRequest } from "../attempt";
import type { Proposal } from "../json";
import type { ProposeCall } from "../loop";
import type { SkillFields } from "../skill-fields";

/** One optimizer call: what to propose, with which model, and where the runner may keep state. */
export interface ProposeRequest extends ProposeCall {
  model: string;
  /** Session folder reserved for this optimizer call. */
  cwd: string;
  onActivity?: (update: ActivityUpdate) => void;
  /** Called with the tokens of each model call, retries included. */
  onUsage?: (usage: TokenUsage) => void;
  translate: Translate;
}

/** One skill analysis that fills goal and task in the form's language. */
export interface DeriveRequest {
  model: string;
  skill: string;
  files: SkillFile[];
  signal: AbortSignal;
  locale: Locale;
  translate: Translate;
  /** Called with the tokens of each model call, retries included. */
  onUsage?: (usage: TokenUsage) => void;
}

/**
 * Everything the trainer needs from an inference provider, bound to one provider
 * configuration. Static, renderer-visible capabilities live in the shared descriptor table
 * (`PROVIDERS` in src/shared/provider.ts).
 */
export interface InferenceProvider {
  /**
   * Runs the target model as an agent in an attempt or check-author folder. Every provider
   * reports the run's tokens, and its cost where known, through `onUsage`.
   */
  execute(input: ExecuteRequest): Promise<AgentTrace>;
  /** Asks the optimizer model for skill edits or a skill draft. */
  propose(input: ProposeRequest): Promise<Proposal>;
  /** Reads a skill and suggests goal and task for the form. */
  deriveFields(input: DeriveRequest): Promise<SkillFields>;
  /** Current account or key state; may throw, and the caller reports that as an error state. */
  authStatus(t: Translate): Promise<AuthStatus>;
  /**
   * Browser sign-in for `signIn` providers. Resolves to the new account, or to undefined when
   * the caller should read `authStatus` afterwards.
   */
  login?(openBrowser: (url: string) => Promise<unknown>): Promise<AuthStatus | undefined>;
  /** The provider's model catalog; throws when it cannot be loaded. */
  listModels(): Promise<ModelOption[]>;
}
