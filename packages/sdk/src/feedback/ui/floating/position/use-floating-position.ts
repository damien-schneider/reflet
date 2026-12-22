import { useRef, useState } from "react";
import type { Point, RefletFeedbackProps } from "../../../types";
import { anchorFor, edgesOf, floatingStyles, sameOr } from "./floating-anchor";
import { useMoveHandle } from "./use-move-handle";
import { useStoredPlacement } from "./use-stored-placement";
import { useWindowFit } from "./use-window-fit";

export function useFloatingPosition<Root extends HTMLElement = HTMLDivElement>(
  corner: RefletFeedbackProps["position"] = "bottom-right",
  isPanelOpen = false,
  {
    anchorSelector = ".root",
    persistKey,
  }: { anchorSelector?: string; persistKey?: string } = {}
) {
  const rootRef = useRef<Root>(null);
  const edges = edgesOf(corner);
  // Where the user put it (persisted) vs. where today's window lets it sit (never persisted).
  const { placement, setPlacement } = useStoredPlacement(persistKey);
  const { fittedAnchor, setFittedAnchor, viewport } = useWindowFit(
    rootRef,
    edges
  );
  const [positionedPanelOpen, setPositionedPanelOpen] = useState(isPanelOpen);
  const position = fittedAnchor ?? placement;

  const resetPosition = () => {
    setPlacement(null);
    setFittedAnchor(null);
  };
  if (positionedPanelOpen !== isPanelOpen) {
    setPositionedPanelOpen(isPanelOpen);
    resetPosition();
  }

  const handleProps = useMoveHandle(rootRef, (point: Point, bounds) => {
    const anchor = anchorFor(point, bounds, edges);
    setFittedAnchor(null);
    setPlacement((current) => sameOr(current, anchor));
  });

  return {
    handleProps,
    /** Null while docked by CSS; non-null once moved by the user or fitted into the window. */
    position,
    resetPosition,
    rootRef,
    styles: floatingStyles({ anchorSelector, edges, position, viewport }),
  };
}
