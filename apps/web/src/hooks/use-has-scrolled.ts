"use client";

import { useSyncExternalStore } from "react";

const HALF_A_SCREEN = 0.5;

const subscribe = (onChange: () => void) => {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
};

const isPastHalfAScreen = () =>
  window.scrollY >= window.innerHeight * HALF_A_SCREEN;

const isAtTopOnServer = () => false;

/** True below the first half screen: the visitor has begun to read. */
export const useHasScrolled = () =>
  useSyncExternalStore(subscribe, isPastHalfAScreen, isAtTopOnServer);
