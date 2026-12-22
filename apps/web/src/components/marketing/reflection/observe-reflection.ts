import { observeMotionVisibility } from "@/components/marketing/motion/observe-motion-visibility";
import { observeTheme } from "@/components/marketing/motion/observe-theme";
import { createReflectionLoop } from "@/components/marketing/reflection/reflection-loop";

/** Keeps the canvas showing `source` reflected in water. Returns a cleanup. */
export function observeReflection(
  canvas: HTMLCanvasElement,
  source: HTMLElement
) {
  const context = canvas.getContext("2d");
  if (!context) {
    return () => undefined;
  }
  const { refresh, setMode, stir, stop } = createReflectionLoop({
    canvas,
    context,
    source,
  });
  const stirAt = (event: PointerEvent) => stir(event.offsetY);

  const stopVisibility = observeMotionVisibility(canvas, setMode);
  const stopTheme = observeTheme(refresh);
  const size = new ResizeObserver(refresh);
  size.observe(source);
  document.fonts.ready.then(refresh, () => undefined);
  canvas.addEventListener("pointermove", stirAt, { passive: true });
  return () => {
    stop();
    stopVisibility();
    stopTheme();
    size.disconnect();
    canvas.removeEventListener("pointermove", stirAt);
  };
}
