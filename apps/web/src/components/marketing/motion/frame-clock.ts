const LONGEST_STEP_MS = 50;
/** Lets a 60 Hz display that wakes a hair early keep its frame. */
const EARLY_FRAME_MS = 2;

interface Frame {
  /** Milliseconds this clock has been running, pauses left out. */
  elapsed: number;
  step: number;
  /** Real milliseconds since the last frame, however long it took. */
  waited: number;
}

/**
 * One requestAnimationFrame loop. `render` answers with the frame rate it needs
 * next, so a calm scene costs half as much as one that is changing, and a scene
 * that answers 0 sleeps until `wake`.
 */
export function createFrameClock(render: (frame: Frame) => number) {
  let request = 0;
  let previous = 0;
  let elapsed = 0;
  let rate = 60;
  let isAllowed = false;

  function advance(now: number) {
    request = 0;
    const waited = now - previous;
    if (waited >= 1000 / rate - EARLY_FRAME_MS) {
      const step = Math.min(waited, LONGEST_STEP_MS);
      previous = now;
      elapsed += step;
      rate = render({ elapsed, step, waited });
    }
    schedule();
  }

  function schedule() {
    if (isAllowed && rate > 0 && request === 0) {
      request = requestAnimationFrame(advance);
    }
  }

  return {
    pause() {
      isAllowed = false;
      cancelAnimationFrame(request);
      request = 0;
    },
    /** Draws the scene as it is, without letting time pass. */
    paint() {
      render({ elapsed, step: 0, waited: 0 });
    },
    resume() {
      isAllowed = true;
      rate = 60;
      previous = performance.now();
      schedule();
    },
    wake() {
      if (!isAllowed) {
        return;
      }
      if (request === 0) {
        previous = performance.now();
      }
      rate = 60;
      schedule();
    },
  };
}

export type FrameClock = ReturnType<typeof createFrameClock>;
