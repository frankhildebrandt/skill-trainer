import { useRef, type UIEvent } from "react";

/** Scroll handlers of a pane that follows its newest content. */
export interface StickToBottom {
  onScroll: (event: UIEvent<HTMLElement>) => void;
  ref: (node: HTMLElement | null) => void;
  /** Follows new content again, e.g. after the user opened another agent. */
  stick: () => void;
}

/** How close to the bottom a scrolled pane still counts as following new content. */
const STICK_THRESHOLD_PX = 48;

/**
 * Keeps a scrolling pane at its bottom while the user has not scrolled away. The returned ref
 * callback is new on every render on purpose: React then calls it after each render, which
 * scrolls the pane to the newest content.
 */
export function useStickToBottom(): StickToBottom {
  const sticking = useRef(true);
  return {
    onScroll: (event: UIEvent<HTMLElement>) => {
      const node = event.currentTarget;
      sticking.current = node.scrollHeight - node.scrollTop - node.clientHeight < STICK_THRESHOLD_PX;
    },
    ref: (node: HTMLElement | null) => {
      if (node && sticking.current) node.scrollTop = node.scrollHeight;
    },
    stick: () => {
      sticking.current = true;
    },
  };
}
