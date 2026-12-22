import type { CrowdFrame } from "@/features/homepage/components/hero/crowd/paint/crowd-painter";
import {
  paintCrowd,
  readPalette,
} from "@/features/homepage/components/hero/crowd/paint/crowd-painter";
import { createSharpness } from "@/features/homepage/components/hero/crowd/paint/crowd-sharpness";

export type CrowdSurface = ReturnType<typeof createCrowdSurface>;

/** The pixels the crowd is painted on: how many, which colors, what is stale. */
export function createCrowdSurface(
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D
) {
  const sharpness = createSharpness();
  let palette = readPalette(canvas);
  let isStale = true;

  function resize({ height, width }: { height: number; width: number }) {
    const ratio = sharpness.ratio(window.devicePixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    isStale = true;
  }

  return {
    /** Hears how long a lively frame took and gives up pixels if it must. */
    easeOff(waited: number) {
      if (sharpness.easeOff(waited)) {
        resize({ height: canvas.clientHeight, width: canvas.clientWidth });
      }
    },
    /** The next paint covers everything, not only the ripples. */
    invalidate() {
      isStale = true;
    },
    paint(frame: CrowdFrame, isMoving: boolean) {
      const isWholeRoom = isStale || isMoving;
      paintCrowd(
        {
          context,
          height: canvas.clientHeight,
          palette,
          ratio: canvas.width / Math.max(1, canvas.clientWidth),
          width: canvas.clientWidth,
        },
        isWholeRoom ? { ...frame, region: null } : frame
      );
      isStale = false;
    },
    readColours() {
      palette = readPalette(canvas);
    },
    /** Setting the size also empties the canvas. */
    resize,
  };
}
