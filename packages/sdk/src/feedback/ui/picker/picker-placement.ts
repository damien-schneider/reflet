import type { VisibleViewport } from "../visible-viewport";

const LABEL_HEIGHT = 24;
const LABEL_GAP = 6;
const NOTE_GAP = 10;
const EDGE_GAP = 12;

export interface CardSize {
  height: number;
  width: number;
}

/** Below the element, else above, else beside it, else over its lower end: always inside the visible window. */
export function noteCardPosition(
  rect: DOMRect,
  view: VisibleViewport,
  card: CardSize
) {
  const viewLeft = view.left + EDGE_GAP;
  const viewRight = view.left + view.width - EDGE_GAP;
  const viewTop = view.top + EDGE_GAP;
  const viewBottom = view.top + view.height - EDGE_GAP;
  const fitLeft = (left: number) =>
    Math.max(viewLeft, Math.min(left, viewRight - card.width));
  const fitTop = (top: number) =>
    Math.max(viewTop, Math.min(top, viewBottom - card.height));

  const below = rect.bottom + NOTE_GAP;
  if (below >= viewTop && below + card.height <= viewBottom) {
    return { left: fitLeft(rect.left), top: below };
  }
  const above = rect.top - NOTE_GAP - card.height;
  if (above >= viewTop && rect.top <= viewBottom) {
    return { left: fitLeft(rect.left), top: above };
  }
  const besideTop = fitTop(rect.top);
  const right = rect.right + NOTE_GAP;
  if (right + card.width <= viewRight) {
    return { left: right, top: besideTop };
  }
  const left = rect.left - NOTE_GAP - card.width;
  if (left >= viewLeft) {
    return { left, top: besideTop };
  }
  return {
    left: fitLeft(rect.left),
    top: fitTop(Math.min(rect.bottom, viewBottom) - card.height),
  };
}

export function labelTop(rect: DOMRect, view: VisibleViewport): number {
  const above = rect.top - LABEL_HEIGHT - LABEL_GAP;
  if (above >= view.top) {
    return above;
  }
  const below = rect.bottom + LABEL_GAP;
  if (below + LABEL_HEIGHT <= view.top + view.height) {
    return below;
  }
  return Math.max(rect.top, view.top) + LABEL_GAP;
}
