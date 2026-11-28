import { useCallback, useEffect, useState } from "react";
import type { ProjectOverview } from "@shared/manifest/overview";
import type { TrainerApi } from "@shared/types";
import { messageOf } from "./format";

/** The loaded project overview, a load error, and ways to reload or replace it. */
export interface ProjectOverviewState {
  overview: ProjectOverview | null;
  error: string | null;
  reload: () => void;
  /** Shows an overview the backend returned from another call, or the error of that call. */
  show: (result: Promise<ProjectOverview>) => void;
}

/**
 * Loads the overview of a project folder whenever the folder changes, the view becomes active
 * or `reload` is called. Hidden views do not load.
 */
export function useProjectOverview(api: TrainerApi | undefined, workspace: string, active: boolean): ProjectOverviewState {
  const [overview, setOverview] = useState<ProjectOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);

  const show = useCallback((result: Promise<ProjectOverview>) => {
    void result.then((next) => {
      setOverview(next);
      setError(null);
    }).catch((err: unknown) => setError(messageOf(err)));
  }, []);

  useEffect(() => {
    const folder = workspace.trim();
    if (!api || !active) return;
    if (!folder) {
      setOverview(null);
      setError(null);
      return;
    }
    let cancelled = false;
    void api.loadProject(folder).then((next) => {
      if (cancelled) return;
      setOverview(next);
      setError(null);
    }).catch((err: unknown) => {
      if (cancelled) return;
      setOverview(null);
      setError(messageOf(err));
    });
    return () => {
      cancelled = true;
    };
  }, [api, workspace, active, generation]);

  return { overview, error, reload: () => setGeneration((value) => value + 1), show };
}
