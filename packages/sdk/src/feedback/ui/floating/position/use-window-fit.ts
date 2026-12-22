import type { RefObject } from "react";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Point } from "../../../types";
import { onViewportChange, visibleViewport } from "../../visible-viewport";
import type { FloatingEdges } from "./floating-anchor";
import { anchorFor, clampPosition, sameOr } from "./floating-anchor";

/** The anchor that brings an overflowing element back into today's window, null while it fits where it is. */
export function useWindowFit(
  rootRef: RefObject<HTMLElement | null>,
  edges: FloatingEdges
) {
  const [fittedAnchor, setFittedAnchor] = useState<Point | null>(null);
  const [viewport, setViewport] = useState(visibleViewport);

  // Every render, on the layout box: an entrance transform would read as overflow.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || root.offsetWidth === 0) {
      return;
    }
    const bounds = new DOMRect(
      root.offsetLeft,
      root.offsetTop,
      root.offsetWidth,
      root.offsetHeight
    );
    const fitted = clampPosition(bounds, bounds, viewport);
    if (
      Math.abs(fitted.x - bounds.x) > 0.5 ||
      Math.abs(fitted.y - bounds.y) > 0.5
    ) {
      const anchor = anchorFor(fitted, bounds, edges);
      setFittedAnchor((current) => sameOr(current, anchor));
    }
  });

  /** Back to the user's placement first; the layout effect then refits it to the new room. */
  useEffect(() => {
    const refit = () => setFittedAnchor(null);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refit);
    if (rootRef.current) {
      observer?.observe(rootRef.current);
    }
    const stopListening = onViewportChange(() => {
      setViewport(visibleViewport());
      refit();
    });
    return () => {
      observer?.disconnect();
      stopListening();
    };
  }, [rootRef]);

  return { fittedAnchor, setFittedAnchor, viewport };
}
