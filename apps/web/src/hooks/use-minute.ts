"use client";

import { useSyncExternalStore } from "react";

const MINUTE_MS = 60_000;

const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | undefined;

/** One clock for every age and countdown on the page. */
function subscribeToMinutes(onTick: () => void) {
  listeners.add(onTick);
  ticker ??= setInterval(() => {
    for (const listener of listeners) {
      listener();
    }
  }, MINUTE_MS);

  return () => {
    listeners.delete(onTick);
    if (listeners.size === 0) {
      clearInterval(ticker);
      ticker = undefined;
    }
  };
}

const getMinute = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;
const getServerMinute = () => null;

/** The time, to the minute, on pages only a browser ever draws. */
export const useNow = (): number =>
  useSyncExternalStore(subscribeToMinutes, getMinute, getMinute);

/**
 * The time, to the minute. Null on the server, where nobody knows what time it
 * is for the reader.
 */
export const useMinute = (): number | null =>
  useSyncExternalStore(subscribeToMinutes, getMinute, getServerMinute);
