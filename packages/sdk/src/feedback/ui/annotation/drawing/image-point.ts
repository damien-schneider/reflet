import type { Point } from "../../../types";

/** Where a pointer is on the screenshot itself, whatever size it is shown at, kept inside its edges. */
export function toImagePoint(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number
): Point {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: Math.max(
      0,
      Math.min(
        canvas.width,
        ((clientX - bounds.left) / bounds.width) * canvas.width
      )
    ),
    y: Math.max(
      0,
      Math.min(
        canvas.height,
        ((clientY - bounds.top) / bounds.height) * canvas.height
      )
    ),
  };
}
