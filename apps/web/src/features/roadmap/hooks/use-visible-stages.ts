"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Most of a lane is on screen. The one that peeks in does not count. */
const VISIBLE_SHARE = 0.7;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const lanesOf = (viewport: HTMLElement | null): HTMLElement[] => [
  ...(viewport?.querySelectorAll<HTMLElement>("[data-stage-id]") ?? []),
];

/** What an observer would say, in time for the first paint. */
function hiddenLanes(viewport: HTMLElement | null): Set<string> {
  const view = viewport?.getBoundingClientRect() ?? new DOMRect();
  const hidden = lanesOf(viewport).filter((lane) => {
    const { left, right, width } = lane.getBoundingClientRect();
    const shown = Math.min(right, view.right) - Math.max(left, view.left);
    return shown < width * VISIBLE_SHARE;
  });
  return new Set(hidden.map(({ dataset }) => dataset.stageId ?? ""));
}

/** Which lanes fit on screen, and the way to the others. */
export function useVisibleStages(stageIds: readonly string[]) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set());
  const allIds = stageIds.join();

  // The way to the other lanes takes a line of its own on a phone. Added after
  // the first paint, it would push the board down.
  useLayoutEffect(() => {
    if (allIds) {
      setHiddenIds(hiddenLanes(viewportRef.current));
    }
  }, [allIds]);

  useEffect(() => {
    const viewport = viewportRef.current;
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
  }, [allIds]);

  const visibleIds = stageIds.filter((id) => !hiddenIds.has(id));

  const scrollToStage = (stageId: string | undefined) => {
    const viewport = viewportRef.current;
    const lane = lanesOf(viewport).find(
      ({ dataset }) => dataset.stageId === stageId
    );
    if (viewport && lane) {
      viewport.scrollTo({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        left:
          viewport.scrollLeft +
          lane.getBoundingClientRect().left -
          viewport.getBoundingClientRect().left -
          Number.parseFloat(
            getComputedStyle(viewport).scrollPaddingLeft || "0"
          ),
      });
    }
  };

  return { scrollToStage, viewportRef, visibleIds };
}
