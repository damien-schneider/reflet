"use client";

import { useEffect, useLayoutEffect, useState } from "react";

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

/** Which lanes fit on screen, and the way to the others. */
export function useVisibleStages(stageIds: readonly string[]) {
  // State, not a ref: the board leaves the page while no request matches a
  // search, and the one that comes back has lanes of its own to measure.
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set());
  const allIds = stageIds.join();

  // The way to the other lanes takes a line of its own on a phone. Added after
  // the first paint, it would push the board down.
  useLayoutEffect(() => {
    if (viewport && allIds) {
      setHiddenIds(hiddenLanes(viewport));
    }
  }, [allIds, viewport]);

  useEffect(() => {
    if (!(viewport && allIds)) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setHiddenIds((previous) => {
          const next = new Set(previous);
          for (const { intersectionRatio, target } of entries) {
            const id =
              target instanceof HTMLElement
                ? target.dataset.stageId
                : undefined;
            if (!id) {
              continue;
            }
            if (intersectionRatio >= VISIBLE_SHARE) {
              next.delete(id);
            } else {
              next.add(id);
            }
          }
          return next;
        });
      },
      { root: viewport, threshold: VISIBLE_SHARE }
    );
    for (const lane of lanesOf(viewport)) {
      observer.observe(lane);
    }
    return () => observer.disconnect();
  }, [allIds, viewport]);

  const visibleIds = stageIds.filter((id) => !hiddenIds.has(id));

  const scrollToStage = (stageId: string | undefined) => {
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

  return { scrollToStage, viewportRef: setViewport, visibleIds };
}
