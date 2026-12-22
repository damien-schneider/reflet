"use client";

import { useEffect, useState } from "react";

const SECOND_MS = 1000;

/** Counts down to a moment, then stays at 0. */
export function useSecondsLeft(until: number | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  const left =
    until === undefined ? 0 : Math.max(0, Math.ceil((until - now) / SECOND_MS));
  const isRunning = left > 0;

  useEffect(() => {
    if (!isRunning) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), SECOND_MS);
    return () => clearInterval(timer);
  }, [isRunning]);

  return left;
}
