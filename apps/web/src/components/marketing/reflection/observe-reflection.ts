import { createFrameClock } from "@/components/marketing/motion/frame-clock";
import { observeMotionVisibility } from "@/components/marketing/motion/observe-motion-visibility";
import { observeTheme } from "@/components/marketing/motion/observe-theme";
import { createMirrorImage } from "@/components/marketing/reflection/mirror-text";
import type { Ripple } from "@/components/marketing/reflection/water-surface";
import { drawWater } from "@/components/marketing/reflection/water-surface";

const LARGEST_RATIO = 2;
const RIPPLE_DECAY_MS = 1400;
const CALM_RATE = 30;

/** Keeps the canvas showing `source` reflected in water. Returns a cleanup. */
export function observeReflection(
  canvas: HTMLCanvasElement,
  source: HTMLElement
) {
  const context = canvas.getContext("2d");
  if (!context) {
    return () => undefined;
  }
  const ripple: Ripple = { strength: 0, y: 0 };
  let image: HTMLCanvasElement | null = null;

  const clock = createFrameClock(({ elapsed, step }) => {
    if (image) {
      ripple.strength = Math.max(0, ripple.strength - step / RIPPLE_DECAY_MS);
      drawWater(
        {
          context,
          height: canvas.clientHeight,
          image,
          ratio: canvas.width / canvas.clientWidth,
          width: canvas.clientWidth,
        },
        elapsed,
        ripple
      );
    }
    return CALM_RATE;
  });

  function rebuild() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0 || !source.isConnected) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio, LARGEST_RATIO);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    image = createMirrorImage({ height, ratio, source, width });
    clock.paint();
  }

  function stir(event: PointerEvent) {
    ripple.y = event.offsetY;
    ripple.strength = Math.min(1, ripple.strength + 0.12);
  }

  const stopVisibility = observeMotionVisibility(canvas, (mode) => {
    clock.pause();
    if (mode === "hidden") {
      return;
    }
    if (!image) {
      rebuild();
    }
    if (mode === "moving") {
      clock.resume();
    }
  });
  const refresh = () => {
    if (image) {
      rebuild();
    }
  };
  const size = new ResizeObserver(refresh);
  size.observe(source);
  const stopTheme = observeTheme(refresh);
  document.fonts.ready.then(refresh, () => undefined);
  canvas.addEventListener("pointermove", stir, { passive: true });
  return () => {
    clock.pause();
    stopVisibility();
    stopTheme();
    size.disconnect();
    canvas.removeEventListener("pointermove", stir);
  };
}
