"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** Most of a lane is on screen. The one that peeks in does not count. */
const VISIBLE_SHARE = 0.7;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** "auto" when none is set, which is no number. */
const scrollPaddingOf = (viewport: HTMLElement): number =>
  Number.parseFloat(getComputedStyle(viewport).scrollPaddingLeft) || 0;

const lanesOf = (viewport: HTMLElement): HTMLElement[] => [
  ...viewport.querySelectorAll<HTMLElement>("[data-stage-id]"),
];

/** What an observer would say, in time for the first paint. */
function hiddenLanes(viewport: HTMLElement): Set<string> {
  const view = viewport.getBoundingClientRect();
  const hidden = lanesOf(viewport).filter((lane) => {
    const { left, right, width } = lane.getBoundingClientRect();
    const shown = Math.min(right, view.right) - Math.max(left, view.left);
    return shown < width * VISIBLE_SHARE;
  });
  return new Set(hidden.map(({ dataset }) => dataset.stageId ?? ""));
}

const withEntries = (
  hiddenIds: ReadonlySet<string>,
  entries: readonly IntersectionObserverEntry[]
): Set<string> => {
  const next = new Set(hiddenIds);
  for (const { intersectionRatio, target } of entries) {
    const id = target instanceof HTMLElement && target.dataset.stageId;
    if (id && intersectionRatio >= VISIBLE_SHARE) {
      next.delete(id);
    } else if (id) {
      next.add(id);
    }
  }
  return next;
};

/**
 * Which lanes fit on screen, and the way to the others. The board can leave the
 * page, while no request matches a search: `isOnPage` says whether it is there.
 */
export function useVisibleStages(
  stageIds: readonly string[],
  isOnPage: boolean
) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set());
  const allIds = stageIds.join();

  // The way to the other lanes takes a line of its own on a phone. Added after
  // the first paint, it would push the board down.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!(viewport && isOnPage && allIds)) {
      return;
    }
    setHiddenIds(hiddenLanes(viewport));
    const observer = new IntersectionObserver(
      (entries) => setHiddenIds((current) => withEntries(current, entries)),
      { root: viewport, threshold: VISIBLE_SHARE }
    );
    for (const lane of lanesOf(viewport)) {
      observer.observe(lane);
    }
    return () => observer.disconnect();
  }, [allIds, isOnPage]);

  const visibleIds = stageIds.filter((id) => !hiddenIds.has(id));

  const scrollToStage = (stageId: string | undefined) => {
    const viewport = viewportRef.current;
    const lane =
      viewport &&
      lanesOf(viewport).find(({ dataset }) => dataset.stageId === stageId);
    if (lane) {
      viewport.scrollTo({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        left:
          viewport.scrollLeft +
          lane.getBoundingClientRect().left -
          viewport.getBoundingClientRect().left -
          scrollPaddingOf(viewport),
      });
    }
  };

  return { scrollToStage, viewportRef, visibleIds };
}
