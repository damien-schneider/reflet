import { REDUCED_MOTION_QUERY } from "@/components/marketing/motion/use-motion-preference";

export type MotionMode = "hidden" | "still" | "moving";

/**
 * Tells a canvas when it may move: never off-screen or in a hidden tab, and
 * only one still frame when the visitor asked for less motion.
 */
export function observeMotionVisibility(
  element: Element,
  onModeChange: (mode: MotionMode) => void
) {
  const preference = window.matchMedia(REDUCED_MOTION_QUERY);
  let isOnScreen = false;

  function report() {
    if (!isOnScreen || document.hidden) {
      onModeChange("hidden");
      return;
    }
    onModeChange(preference.matches ? "still" : "moving");
  }

  const visibility = new IntersectionObserver((entries) => {
    isOnScreen = entries.at(-1)?.isIntersecting ?? false;
    report();
  });
  visibility.observe(element);
  document.addEventListener("visibilitychange", report);
  preference.addEventListener("change", report);
  return () => {
    visibility.disconnect();
    document.removeEventListener("visibilitychange", report);
    preference.removeEventListener("change", report);
  };
}
