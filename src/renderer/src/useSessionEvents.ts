import { useEffect, useReducer, type Dispatch } from "react";
import type { TrainerApi } from "@shared/types";
import { INITIAL_SESSION_VIEW, sessionView, type SessionView, type SessionViewAction } from "./session-view";

/** The session view of one training tab, fed by the trainer events that carry its ID. */
export function useSessionEvents(api: TrainerApi | undefined, sessionId: string): [SessionView, Dispatch<SessionViewAction>] {
  const [view, dispatch] = useReducer(sessionView, INITIAL_SESSION_VIEW);
  useEffect(() => {
    if (!api) return;
    return api.onEvent((event) => {
      if (event.sessionId === sessionId) dispatch({ type: "event", event, at: Date.now() });
    });
  }, [api, sessionId]);
  return [view, dispatch];
}
