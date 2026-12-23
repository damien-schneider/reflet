import type { RefObject } from "react";
import { useLayoutEffect } from "react";
import {
  enterPage,
  leavePositionAt,
  settlePage,
} from "@/components/page/pane/scroll-memory";

/** A page that is still this short by then lost what it showed before. */
const GIVE_UP_MS = 4000;
const TAKES_OVER = ["keydown", "pointerdown", "touchstart", "wheel"] as const;

/** Goes down as the content arrives, until the place is there. */
const returnTo = (viewport: HTMLElement, top: number): (() => void) => {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const settle = () => {
    settlePage();
    stop();
  };
  const move = () => {
    viewport.scrollTop = top;
    if (Math.abs(viewport.scrollTop - top) <= 1) {
      settle();
    }
  };
  const growth = new ResizeObserver(move);
  const timer = window.setTimeout(settle, GIVE_UP_MS);
  controller.signal.addEventListener("abort", () => {
    growth.disconnect();
    window.clearTimeout(timer);
  });
  for (const child of viewport.children) {
    growth.observe(child);
  }
  /** Whoever scrolls by hand meanwhile decides. */
  for (const type of TAKES_OVER) {
    viewport.addEventListener(type, settle, {
      passive: true,
      signal: controller.signal,
    });
  }
  move();
  return stop;
};

/** Remembers where a page was left, and returns there on the way back. */
export const useScrollMemory = (
  viewportRef: RefObject<HTMLElement | null>,
  isOn: boolean
): void => {
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!(viewport && isOn)) {
      return;
    }
    const top = enterPage();
    const stopReturning = top > 0 ? returnTo(viewport, top) : undefined;
    const remember = () => leavePositionAt(viewport.scrollTop);
    viewport.addEventListener("scroll", remember, { passive: true });
    return () => {
      viewport.removeEventListener("scroll", remember);
      stopReturning?.();
    };
  }, [isOn, viewportRef]);
};
