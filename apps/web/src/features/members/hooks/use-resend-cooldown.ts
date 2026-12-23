"use client";

import { useEffect, useState } from "react";

/** The server refuses a second email sooner than this. */
const COOLDOWN_MS = 60_000;

/** True for a minute after an invite went out. */
export function useResendCooldown(sentAt: number): boolean {
  const [coolUntil, setCoolUntil] = useState<number | null>(null);
  const until = sentAt + COOLDOWN_MS;

  useEffect(() => {
    const wait = until - Date.now();
    if (wait <= 0) {
      return;
    }
    const start = setTimeout(() => setCoolUntil(until), 0);
    const stop = setTimeout(() => setCoolUntil(null), wait);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [until]);

  return coolUntil === until;
}
