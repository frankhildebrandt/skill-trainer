import type { Locale, Translate, TranslationKey } from "@shared/i18n";
import type { ScenarioOverview, SkillWarning } from "@shared/manifest/overview";
import type { ScenarioRecord } from "@shared/manifest/state";
import type { ScenarioStatus, StaleReason } from "@shared/manifest/status";

const STATUS: Record<ScenarioStatus, TranslationKey> = {
  untrained: "project.statusUntrained",
  current: "project.statusCurrent",
  stale: "project.statusStale",
};

const REASON: Record<StaleReason, TranslationKey> = {
  skill: "project.reasonSkill",
  scenario: "project.reasonScenario",
  target: "project.reasonTarget",
};

/** A scenario's status with the reasons it went stale, such as "stale · skill changed". */
export function statusLabel(scenario: Pick<ScenarioOverview, "status" | "reasons">, t: Translate): string {
  return [t(STATUS[scenario.status]), ...scenario.reasons.map((reason) => t(REASON[reason]))].join(" · ");
}

/** CSS tone of a scenario status: good when current, bad when stale, neutral when untrained. */
export function statusTone(status: ScenarioStatus): "good" | "bad" | "" {
  if (status === "current") return "good";
  return status === "stale" ? "bad" : "";
}

/** When, for which model and how well a scenario was last trained. */
export function recordLabel(record: ScenarioRecord, locale: Locale, t: Translate): string {
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(record.trainedAt));
  const score = t("project.score", {
    passes: record.best.passes, runs: record.best.runs, before: record.baseline.passes, beforeRuns: record.baseline.runs,
  });
  return `${t("project.lastTrained", { date, model: record.target.model })} · ${score}`;
}

/** A naming warning in words: the frontmatter name is missing or differs from the required one. */
export function warningLabel(warning: SkillWarning, t: Translate): string {
  if (warning.actual === null) return t("project.nameMissing", { expected: warning.expected });
  return t("project.nameMismatch", { expected: warning.expected, actual: warning.actual });
}
