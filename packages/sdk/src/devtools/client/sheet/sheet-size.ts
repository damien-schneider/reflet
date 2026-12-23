import type { VisibleViewport } from "../../../feedback/ui/visible-viewport";

export type ResizeAxis = "both" | "height" | "width";

export interface SheetSize {
  /** Null keeps the sheet full height. */
  height: number | null;
  width: number;
}

export interface ResizeDelta {
  dx: number;
  dy: number;
}

export const DEFAULT_WIDTH = 480;
const MIN_WIDTH = 320;
const MIN_HEIGHT = 240;
const EDGE_GAP = 12;

/**
 * The stored size is the preference; what renders is that preference fitted
 * to today's window, so shrinking the window never loses the chosen size.
 */
export function fitted(size: SheetSize, viewport: VisibleViewport): SheetSize {
  const maxWidth = viewport.width - EDGE_GAP * 2;
  const maxHeight = viewport.height - EDGE_GAP * 2;
  return {
    height:
      size.height === null || size.height >= maxHeight
        ? null
        : Math.max(Math.min(MIN_HEIGHT, maxHeight), size.height),
    width: Math.min(maxWidth, Math.max(MIN_WIDTH, size.width)),
  };
}

/**
 * Width grows away from the docked side, height grows downward from the top;
 * a height reaching the bottom of the window snaps back to full height.
 */
export function resized(
  from: SheetSize,
  { dx, dy }: ResizeDelta,
  {
    axis,
    side,
    viewport,
  }: { axis: ResizeAxis; side: "left" | "right"; viewport: VisibleViewport }
): SheetSize {
  const widthDirection = side === "right" ? -1 : 1;
  const fullHeight = viewport.height - EDGE_GAP * 2;
  return fitted(
    {
      height: axis === "width" ? from.height : (from.height ?? fullHeight) + dy,
      width: axis === "height" ? from.width : from.width + dx * widthDirection,
    },
    viewport
  );
}
