export interface Point {
  x: number;
  y: number;
}

export interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

export function centerOf(box: Box): Point {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

export function isInside(box: Box, point: Point, margin = 0) {
  return (
    point.x > box.left - margin &&
    point.x < box.left + box.width + margin &&
    point.y > box.top - margin &&
    point.y < box.top + box.height + margin
  );
}

/** High enough that the clearing reads as a bowl and not as an ellipse. */
const CLEARING_POWER = 6;

/**
 * 0 in the middle of a clearing, 1 on its edge, more outside. The crowd uses it
 * to leave air around the headline without drawing a straight border.
 */
export function clearingDepth(box: Box, point: Point) {
  const center = centerOf(box);
  const across = Math.abs(point.x - center.x) / (box.width / 2);
  const down = Math.abs(point.y - center.y) / (box.height / 2);
  return (
    (across ** CLEARING_POWER + down ** CLEARING_POWER) ** (1 / CLEARING_POWER)
  );
}
