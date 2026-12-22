"use client";

import { useSyncExternalStore } from "react";

/** The Tailwind steps at which a page has room for more, or for a second pane. */
const QUERY = {
  lg: "(min-width: 64rem)",
  sm: "(min-width: 40rem)",
  xl: "(min-width: 80rem)",
} as const;

type Step = keyof typeof QUERY;

function getQuery(step: Step): MediaQueryList | undefined {
  return typeof window.matchMedia === "function"
    ? window.matchMedia(QUERY[step])
    : undefined;
}

/** True on the server, so a wide screen never sees the panes jump. */
export function useMinWidth(step: Step): boolean {
  const subscribe = (onChange: () => void) => {
    const query = getQuery(step);
    query?.addEventListener("change", onChange);
    return () => query?.removeEventListener("change", onChange);
  };

  return useSyncExternalStore(
    subscribe,
    () => getQuery(step)?.matches ?? true,
    () => true
  );
}
