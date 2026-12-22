const LARGEST_RATIO = 2;
/** Under 25 frames a second. A browser that saves power still draws 30. */
const SLOW_FRAME_MS = 40;
const SLOW_FRAMES = 20;

/**
 * Pixels per CSS pixel of the crowd. A computer that cannot keep up gets fewer
 * pixels, not fewer people.
 */
export function createSharpness() {
  let largestRatio = LARGEST_RATIO;
  let slowFrames = 0;

  return {
    /** Answers true when the canvas has to be made smaller from now on. */
    easeOff(waited: number) {
      if (largestRatio === 1) {
        return false;
      }
      slowFrames = Math.max(0, slowFrames + (waited > SLOW_FRAME_MS ? 1 : -1));
      if (slowFrames < SLOW_FRAMES) {
        return false;
      }
      largestRatio = 1;
      return true;
    },
    ratio(devicePixelRatio: number) {
      return Math.min(devicePixelRatio, largestRatio);
    },
  };
}
