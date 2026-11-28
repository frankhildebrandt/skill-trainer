export const SKILL_WORKFLOWS = ["train", "pretrain", "create"] as const;

export type SkillWorkflow = (typeof SKILL_WORKFLOWS)[number];

/** Workflows that let the optimizer write a skill draft before any fine-tuning. */
export type DraftWorkflow = Exclude<SkillWorkflow, "train">;

/** What one optimizer call is asked to produce. */
export type ProposalKind = "step" | "slow" | DraftWorkflow;

/** Narrows arbitrary saved or IPC input to a known workflow. */
export function isSkillWorkflow(value: unknown): value is SkillWorkflow {
  return typeof value === "string" && (SKILL_WORKFLOWS as readonly string[]).includes(value);
}

/** True for create and pretrain, whose optimizer drafts a skill after reading the project. */
export function isDraftWorkflow(kind: string | undefined): kind is DraftWorkflow {
  return kind === "create" || kind === "pretrain";
}
