import { useCallback, useEffect, useState } from "react";

const MILLISECONDS_PER_DAY = 86_400_000;

function readDismissedUntil(key: string): number {
  if (typeof window === "undefined") {
    return 0;
  }

  try {
    const value = Number.parseInt(window.localStorage.getItem(key) ?? "", 10);
    if (Number.isFinite(value) && value > Date.now()) {
      return value;
    }
    window.localStorage.removeItem(key);
  } catch {
    return 0;
  }

  return 0;
}

function writeDismissedUntil(key: string, until: number): void {
  try {
    window.localStorage.setItem(key, String(until));
  } catch {
    // storage blocked (private mode, quota) — dismissal just does not persist
  }
}

/** Remembers, across visits, that this reporter hid the widget for some days. */
export function useWidgetDismissal({
  dismissalKey,
  dismissForDays,
}: {
  dismissalKey: string;
  dismissForDays: number | null;
}) {
  const [dismissedUntil, setDismissedUntil] = useState(() =>
    readDismissedUntil(dismissalKey)
  );

  useEffect(() => {
    setDismissedUntil(readDismissedUntil(dismissalKey));
  }, [dismissalKey]);

  /** Returns when the widget comes back, or null when hiding it is not offered. */
  const rememberDismissal = useCallback((): number | null => {
    if (dismissForDays === null) {
      return null;
    }
    const until = Date.now() + dismissForDays * MILLISECONDS_PER_DAY;
    writeDismissedUntil(dismissalKey, until);
    setDismissedUntil(until);
    return until;
  }, [dismissForDays, dismissalKey]);

  return { isDismissed: dismissedUntil > Date.now(), rememberDismissal };
}
