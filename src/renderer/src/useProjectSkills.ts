import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { Translate } from "@shared/i18n";
import type { ProjectSkill, TabAssignment, TrainerApi } from "@shared/types";
import { messageOf } from "./format";

/** Skills found in the project folder, with a note when there are none or listing failed. */
export interface ProjectSkillList {
  skills: ProjectSkill[];
  note: string | null;
}

const NO_PROJECT: ProjectSkillList = { skills: [], note: null };

/** The list for skills found in a project. */
export function foundSkills(skills: ProjectSkill[], t: Translate): ProjectSkillList {
  return { skills, note: skills.length === 0 ? t("app.noSkills") : null };
}

/** The list after listing a project's skills failed. */
export function skillListFailed(err: unknown): ProjectSkillList {
  return { skills: [], note: messageOf(err) };
}

/**
 * Lists the skills of the form's project folder whenever it changes. When an existing-skill
 * workflow has no skill chosen yet and the project has exactly one, that one is selected.
 */
export function useProjectSkills(
  api: TrainerApi | undefined,
  workspacePath: string,
  t: Translate,
  setForm: Dispatch<SetStateAction<TabAssignment>>,
): [ProjectSkillList, Dispatch<SetStateAction<ProjectSkillList>>] {
  const [list, setList] = useState<ProjectSkillList>(NO_PROJECT);
  useEffect(() => {
    if (!api) return;
    const workspace = workspacePath.trim();
    if (!workspace) {
      setList(NO_PROJECT);
      return;
    }
    let cancelled = false;
    void api.listProjectSkills(workspace).then((skills) => {
      if (cancelled) return;
      setList(foundSkills(skills, t));
      setForm((prev) => {
        if (prev.workflow === "create" || prev.workspacePath.trim() !== workspace || prev.skillPath.trim() || skills.length !== 1) return prev;
        return { ...prev, skillPath: skills[0]?.root ?? prev.skillPath };
      });
    }).catch((err: unknown) => {
      if (!cancelled) setList(skillListFailed(err));
    });
    return () => {
      cancelled = true;
    };
  }, [api, workspacePath, t, setForm]);
  return [list, setList];
}
