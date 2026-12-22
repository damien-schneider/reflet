"use client";

import { useSyncExternalStore } from "react";

const MINUTE_MS = 60_000;

const subscribe = (onTick: () => void) => {
  const ticker = setInterval(onTick, MINUTE_MS);
  return () => clearInterval(ticker);
};

/** The time to the minute, so "for 12 minutes" stays true while the page is open. */
const readMinute = () => Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;

export const useNow = (): number =>
  useSyncExternalStore(subscribe, readMinute, readMinute);
