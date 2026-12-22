import type { Point, RefletFeedbackProps } from "../../../types";
import type { VisibleViewport } from "../../visible-viewport";
import { visibleViewport } from "../../visible-viewport";

const EDGE_GAP = 12;

type FloatingCorner = NonNullable<RefletFeedbackProps["position"]>;

/** The two screen edges a floating element is measured from, so it stays put when it or the window grows. */
export interface FloatingEdges {
  horizontal: "left" | "right";
  vertical: "bottom" | "top";
}

export function edgesOf(corner: FloatingCorner): FloatingEdges {
  return {
    horizontal: corner.endsWith("right") ? "right" : "left",
    vertical: corner.startsWith("bottom") ? "bottom" : "top",
  };
}

export function clampPosition(
  point: Point,
  bounds: DOMRect,
  viewport = visibleViewport()
): Point {
  return {
    x: Math.max(
      viewport.left + EDGE_GAP,
      Math.min(
        point.x,
        viewport.left + viewport.width - bounds.width - EDGE_GAP
      )
    ),
    y: Math.max(
      viewport.top + EDGE_GAP,
      Math.min(
        point.y,
        viewport.top + viewport.height - bounds.height - EDGE_GAP
      )
    ),
  };
}

/** Distances from the anchoring edges that put the element at `point`, or as close as the window allows. */
export function anchorFor(
  point: Point,
  bounds: DOMRect,
  edges: FloatingEdges
): Point {
  const fitted = clampPosition(point, bounds);
  const visible = visibleViewport();
  return {
    x:
      edges.horizontal === "right"
        ? visible.left + visible.width - fitted.x - bounds.width
        : fitted.x - visible.left,
    y:
      edges.vertical === "bottom"
        ? visible.top + visible.height - fitted.y - bounds.height
        : fitted.y - visible.top,
  };
}

/** Keeps the current object when nothing moved, so setting it does not render again. */
export function sameOr(current: Point | null, next: Point): Point {
  return current?.x === next.x && current.y === next.y ? current : next;
}

export function floatingStyles({
  anchorSelector,
  edges,
  position,
  viewport,
}: {
  anchorSelector: string;
  edges: FloatingEdges;
  position: Point | null;
  viewport: VisibleViewport;
}): string {
  const { horizontal, vertical } = edges;
  const viewportStyles = `${anchorSelector} { --rf-viewport-width: ${viewport.width}px; --rf-viewport-height: ${viewport.height}px; --rf-viewport-top: ${viewport.top}px; --rf-viewport-bottom: ${viewport.bottom}px; --rf-viewport-left: ${viewport.left}px; --rf-viewport-right: ${viewport.right}px; }`;
  const anchorStyles = position
    ? `${anchorSelector}[data-moved="true"] { left: auto; right: auto; top: auto; bottom: auto; ${horizontal}: ${position.x + viewport[horizontal]}px; ${vertical}: ${position.y + viewport[vertical]}px; }`
    : "";
  return viewportStyles + anchorStyles;
}
