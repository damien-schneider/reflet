import { createFrameClock } from "@/components/marketing/motion/frame-clock";
import type { MotionMode } from "@/components/marketing/motion/observe-motion-visibility";
import { observeMotionVisibility } from "@/components/marketing/motion/observe-motion-visibility";
import { observeTheme } from "@/components/marketing/motion/observe-theme";
import type { CrowdScene } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { createDirector } from "@/features/homepage/components/hero/crowd/crowd-director";
import {
  arrangeCrowd,
  measureRoom,
  stageOf,
} from "@/features/homepage/components/hero/crowd/crowd-layout";
import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";
import {
  paintCrowd,
  readPalette,
} from "@/features/homepage/components/hero/crowd/paint/crowd-painter";

const LARGEST_RATIO = 2;
const LIVELY_RATE = 60;
const CALM_RATE = 30;
/** Fewer than 30 frames a second, for this many frames, is a slow computer. */
const SLOW_FRAME_MS = 34;
const SLOW_FRAMES = 20;

/** Puts the crowd in a canvas that covers `room`. */
export function observeCrowd(
  canvas: HTMLCanvasElement,
  room: HTMLElement,
  onPick: (person: number) => void
) {
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  const director = createDirector();
  let palette = readPalette(canvas);
  let headRadius = 0;
  let mode: MotionMode = "hidden";
  let hasRipples = true;
  let needsFullPaint = true;
  let pointer: Point | null = null;
  let scene: CrowdScene | null = null;
  let now = 0;
  let largestRatio = LARGEST_RATIO;
  let wasMoving = false;
  let slowFrames = 0;

  /** A computer that cannot keep up gets fewer pixels, not fewer people. */
  function easeOff(waited: number) {
    if (!wasMoving || largestRatio === 1) {
      return;
    }
    slowFrames = Math.max(0, slowFrames + (waited > SLOW_FRAME_MS ? 1 : -1));
    if (slowFrames > SLOW_FRAMES) {
      largestRatio = 1;
      setSize(canvas.clientWidth, canvas.clientHeight);
    }
  }

  const clock = createFrameClock(({ elapsed, step, waited }) => {
    easeOff(waited);
    now = elapsed;
    const isStill = mode === "still";
    const { frame, isMoving } = director.advance(
      { now, pointer: isStill ? null : pointer, step },
      { hasRipples, isStill }
    );
    const isWholeRoom = needsFullPaint || isMoving;
    paintCrowd(
      {
        context,
        height: canvas.clientHeight,
        palette,
        ratio: canvas.width / Math.max(1, canvas.clientWidth),
        width: canvas.clientWidth,
      },
      { ...frame, headRadius, region: isWholeRoom ? null : frame.region }
    );
    needsFullPaint = false;
    wasMoving = isMoving;
    if (isMoving) {
      return LIVELY_RATE;
    }
    return hasRipples ? CALM_RATE : 0;
  });

  function refresh() {
    needsFullPaint = true;
    if (mode === "still") {
      director.settle();
    }
    if (mode !== "hidden") {
      clock.paint();
      clock.wake();
    }
  }

  function setSize(width: number, height: number) {
    const ratio = Math.min(window.devicePixelRatio, largestRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    needsFullPaint = true;
  }

  function arrange() {
    const measure = measureRoom(room);
    if (!measure || measure.width === 0) {
      return;
    }
    setSize(measure.width, measure.height);
    const crowd = arrangeCrowd(measure);
    headRadius = crowd.headRadius;
    director.seat(crowd.people, stageOf(measure));
    refresh();
  }

  /** Tells the crowd what happens now, around the card as it is laid out. */
  function restage() {
    const measure = measureRoom(room);
    if (measure && scene) {
      director.direct(scene, stageOf(measure), now);
      refresh();
    }
  }

  function pointOf(event: MouseEvent): Point {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function follow(event: PointerEvent) {
    if (event.pointerType !== "mouse") {
      return;
    }
    pointer = pointOf(event);
    const isOverPerson =
      event.target === canvas && director.personAt(pointer) !== null;
    canvas.toggleAttribute("data-over-person", isOverPerson);
    clock.wake();
  }

  function forget() {
    pointer = null;
    canvas.removeAttribute("data-over-person");
    clock.wake();
  }

  function pick(event: MouseEvent) {
    const person = director.personAt(pointOf(event));
    if (person !== null) {
      onPick(person);
    }
  }

  function repaint() {
    palette = readPalette(canvas);
    refresh();
  }

  arrange();
  const stopVisibility = observeMotionVisibility(canvas, (nextMode) => {
    mode = nextMode;
    clock.pause();
    refresh();
    if (mode === "moving") {
      clock.resume();
    }
  });
  const stopTheme = observeTheme(repaint);
  const size = new ResizeObserver(arrange);
  size.observe(room);
  const cards = new ResizeObserver(restage);
  for (const card of room.querySelectorAll('[data-crowd="card"]')) {
    cards.observe(card);
  }
  document.fonts.ready.then(arrange, () => undefined);
  const listeners = new AbortController();
  const { signal } = listeners;
  room.addEventListener("pointermove", follow, { passive: true, signal });
  room.addEventListener("pointerleave", forget, { signal });
  canvas.addEventListener("click", pick, { signal });
  canvas.addEventListener("contextrestored", repaint, { signal });

  return {
    dispose() {
      clock.pause();
      stopVisibility();
      stopTheme();
      size.disconnect();
      cards.disconnect();
      listeners.abort();
    },
    /** Ripples run until the visitor presses pause. */
    setRipples(areRunning: boolean) {
      hasRipples = areRunning;
      refresh();
    },
    show(nextScene: CrowdScene) {
      scene = nextScene;
      restage();
    },
  };
}
