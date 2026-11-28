import type { Locale, Translate } from "@shared/i18n";
import type { TabAssignment, SessionSummary } from "@shared/types";
import { phaseLabel } from "./labels";
import { bundleChanged, measuredImprovement, resultTitle } from "./report";
import type { ViewPhase } from "./session-view";

export type TabTone = "idle" | "live" | "good" | "bad";

/** Name of a training tab: the new skill's name, the loaded skill, its folder, or a number. */
export function trainingLabel(form: TabAssignment, ordinal: number, skillName: string | null, t: Translate): string {
  const created = form.skillName.trim();
  if (form.workflow === "create" && created) return created;
  if (skillName) return skillName.split(" · ")[0] || skillName;
  const skill = form.skillPath.trim().split(/[/\\]/).filter(Boolean).pop();
  if (skill) return skill;
  return t("app.trainingNumber", { n: ordinal });
}

/** Status line and tone of a training tab: its live phase, or the outcome of its last session. */
export function trainingStatus(
  running: boolean,
  phase: ViewPhase,
  summary: SessionSummary | null,
  liveCount: number,
  locale: Locale,
  t: Translate,
): { status: string; tone: TabTone } {
  if (running) {
    const count = liveCount > 0 ? ` · ${t("app.activeCount", { count: liveCount })}` : "";
    return { status: `${phaseLabel(phase, t)}${count}`, tone: "live" };
  }
  if (!summary) return { status: t("app.ready"), tone: "idle" };
  if (summary.cancelled) return { status: t("app.cancelled"), tone: "bad" };
  if (summary.error) return { status: t("app.error"), tone: "bad" };
  if (measuredImprovement(summary) || bundleChanged(summary)) return { status: resultTitle(summary, locale), tone: "good" };
  return { status: resultTitle(summary, locale), tone: "idle" };
}
