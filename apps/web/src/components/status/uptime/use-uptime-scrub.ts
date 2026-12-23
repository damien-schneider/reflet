"use client";

import { useState, useSyncExternalStore } from "react";
import type { UptimeWindow } from "@/components/status/uptime/uptime-days";
import { lastUtcDays, toUtcDay } from "@/components/status/uptime/uptime-days";

const MINUTE_MS = 60_000;

const subscribeToMinutes = (onTick: () => void) => {
  const ticker = setInterval(onTick, MINUTE_MS);
  return () => clearInterval(ticker);
};
const getToday = () => toUtcDay(Date.now());

export interface UptimeScrub {
  /** The day every row reads right now, or `null` for the whole window. */
  date: string | null;
  dates: string[];
  onDateChange: (date: string | null) => void;
}

/** One day picked across every row of a board. Midnight UTC adds a new day. */
export function useUptimeScrub(window: UptimeWindow): UptimeScrub {
  const today = useSyncExternalStore(subscribeToMinutes, getToday, getToday);
  const [date, setDate] = useState<string | null>(null);
  const dates = lastUtcDays(today, window);
  return {
    date: date !== null && dates.includes(date) ? date : null,
    dates,
    onDateChange: setDate,
  };
}
