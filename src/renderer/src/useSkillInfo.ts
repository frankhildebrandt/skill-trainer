import { useEffect, useState } from "react";
import type { SkillWorkflow, TrainerApi } from "@shared/types";

export interface SkillInfo {
  name: string;
  fileCount: number;
}

/** Name and file count of the selected skill; null for new skills and unreadable paths. */
export function useSkillInfo(api: TrainerApi | undefined, skillPath: string, workflow: SkillWorkflow): SkillInfo | null {
  const [info, setInfo] = useState<SkillInfo | null>(null);
  useEffect(() => {
    if (!api) return;
    const path = skillPath.trim();
    if (!path || workflow === "create") {
      setInfo(null);
      return;
    }
    let cancelled = false;
    void api.readSkill(path).then((preview) => {
      if (!cancelled) setInfo(preview);
    }).catch(() => {
      if (!cancelled) setInfo(null);
    });
    return () => {
      cancelled = true;
    };
  }, [api, skillPath, workflow]);
  return info;
}
