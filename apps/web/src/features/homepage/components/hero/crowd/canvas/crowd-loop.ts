import { createFrameClock } from "@/components/marketing/motion/frame-clock";
import type { MotionMode } from "@/components/marketing/motion/observe-motion-visibility";
import type { CrowdSurface } from "@/features/homepage/components/hero/crowd/canvas/crowd-surface";
import type { CrowdDirector } from "@/features/homepage/components/hero/crowd/crowd-director";
import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";

const LIVELY_RATE = 60;
const CALM_RATE = 30;

interface CrowdLoopOptions {
  director: Pick<CrowdDirector, "advance" | "settle">;
  surface: Pick<CrowdSurface, "easeOff" | "invalidate" | "paint">;
}

/** Fast while somebody moves, calm while only ripples do, asleep otherwise. */
export function createCrowdLoop({ director, surface }: CrowdLoopOptions) {
  let mode: MotionMode = "hidden";
  let hasRipples = true;
  let pointer: Point | null = null;
  let wasMoving = false;

  const clock = createFrameClock(({ elapsed, step, waited }) => {
    if (wasMoving) {
      surface.easeOff(waited);
    }
    const isStill = mode === "still";
    const { frame, isMoving } = director.advance(
      { now: elapsed, pointer: isStill ? null : pointer, step },
      { hasRipples, isStill }
    );
    surface.paint(frame, isMoving);
    wasMoving = isMoving;
    if (isMoving) {
      return LIVELY_RATE;
    }
    return hasRipples ? CALM_RATE : 0;
  });

  /** Paints at once: for a canvas that would show an empty or old picture. */
  function redraw() {
    surface.invalidate();
    if (mode === "still") {
      director.settle();
    }
    if (mode !== "hidden") {
      clock.paint();
      clock.wake();
    }
  }

  /** Paints with the next frame, or now on a page that stands still. */
  function refresh() {
    if (mode === "moving") {
      surface.invalidate();
      clock.wake();
    } else {
      redraw();
    }
  }

  return {
    lookAt(point: Point | null) {
      pointer = point;
      clock.wake();
    },
    redraw,
    refresh,
    setMode(nextMode: MotionMode) {
      mode = nextMode;
      clock.pause();
      redraw();
      if (mode === "moving") {
        clock.resume();
      }
    },
    setRipples(areRunning: boolean) {
      hasRipples = areRunning;
      refresh();
    },
    stop() {
      clock.pause();
    },
  };
}
