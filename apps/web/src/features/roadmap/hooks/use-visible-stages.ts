"use client";

import { useEffect, useRef, useState } from "react";

/** Most of a lane is on screen. The one that peeks in does not count. */
const VISIBLE_SHARE = 0.7;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const laneOf = (viewport: HTMLElement | null, stageId: string | undefined) =>
  [...(viewport?.querySelectorAll<HTMLElement>("[data-stage-id]") ?? [])].find(
    (lane) => lane.dataset.stageId === stageId
  );

/** Which lanes fit on screen, and the way to the others. */
export function useVisibleStages(stageIds: readonly string[]) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(new Set());
  const allIds = stageIds.join();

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
    for (const lane of viewport.querySelectorAll("[data-stage-id]")) {
      observer.observe(lane);
    }
    return () => observer.disconnect();
  }, [allIds]);

  const visibleIds = stageIds.filter((id) => !hiddenIds.has(id));

  const scrollToStage = (stageId: string | undefined) => {
    const viewport = viewportRef.current;
    const lane = laneOf(viewport, stageId);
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
