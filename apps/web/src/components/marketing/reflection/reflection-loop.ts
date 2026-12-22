import { createFrameClock } from "@/components/marketing/motion/frame-clock";
import type { MotionMode } from "@/components/marketing/motion/observe-motion-visibility";
import { createMirrorImage } from "@/components/marketing/reflection/mirror-text";
import type { Ripple } from "@/components/marketing/reflection/water-surface";
import { drawWater } from "@/components/marketing/reflection/water-surface";

const LARGEST_RATIO = 2;
const RIPPLE_DECAY_MS = 1400;
const STIR_STRENGTH = 0.12;
const CALM_RATE = 30;

interface ReflectionLoopOptions {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  source: HTMLElement;
}

/** Mirrors `source` once it is needed and lets the water move over it. */
export function createReflectionLoop({
  canvas,
  context,
  source,
}: ReflectionLoopOptions) {
  const ripple: Ripple = { strength: 0, y: 0 };
  let image: HTMLCanvasElement | null = null;

  const clock = createFrameClock(({ elapsed, step }) => {
    if (image) {
      ripple.strength = Math.max(0, ripple.strength - step / RIPPLE_DECAY_MS);
      const { clientHeight: height, clientWidth: width } = canvas;
      const ratio = canvas.width / width;
      drawWater({ context, height, image, ratio, width }, elapsed, ripple);
    }
    return CALM_RATE;
  });

  function mirror() {
    const { clientHeight: height, clientWidth: width } = canvas;
    if (width === 0 || height === 0 || !source.isConnected) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio, LARGEST_RATIO);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    image = createMirrorImage({ height, ratio, source, width });
    clock.paint();
  }

  return {
    /** The words look different now. Nothing to do before the first look. */
    refresh() {
      if (image) {
        mirror();
      }
    },
    setMode(mode: MotionMode) {
      clock.pause();
      if (mode !== "hidden" && !image) {
        mirror();
      }
      if (mode === "moving") {
        clock.resume();
      }
    },
    stir(y: number) {
      ripple.y = y;
      ripple.strength = Math.min(1, ripple.strength + STIR_STRENGTH);
    },
    stop() {
      clock.pause();
    },
  };
}
