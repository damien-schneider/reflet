import type { RefObject } from "react";
import { useEffect } from "react";
import { startsInWidget } from "../widget-events";
import { elementUnder } from "./element-walk";

/** Keeps a press on the page from reaching the page. */
export function swallow(event: Event) {
  if (startsInWidget(event)) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
}

const SWALLOWED_EVENTS = [
  "mousedown",
  "mouseup",
  "click",
  "contextmenu",
] as const;

function useCrosshairCursor() {
  useEffect(() => {
    const previousCursor = document.body.style.cursor;
    document.body.style.cursor = "crosshair";
    return () => {
      document.body.style.cursor = previousCursor;
    };
  }, []);
}

/** Aims at whatever is under the pointer and pins it on release. The page never sees the press. */
export function usePointerAim({
  aimAt,
  pin,
  pinnedRef,
}: {
  aimAt: (element: Element) => void;
  pin: (element: Element, wantsCode: boolean) => void;
  pinnedRef: RefObject<boolean>;
}) {
  useCrosshairCursor();

  useEffect(() => {
    const aimUnder = (event: PointerEvent) => {
      const element = elementUnder(event.clientX, event.clientY);
      if (element) {
        aimAt(element);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (!(pinnedRef.current || startsInWidget(event))) {
        aimUnder(event);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (startsInWidget(event)) {
        return;
      }
      swallow(event);
      // Touch has no hover: the press itself is what aims.
      if (!pinnedRef.current) {
        aimUnder(event);
      }
    };

    const onPointerUp = (event: PointerEvent) => {
      if (startsInWidget(event)) {
        return;
      }
      swallow(event);
      const isPrimaryPress = event.button === 0;
      if (pinnedRef.current || !isPrimaryPress) {
        return;
      }
      const element = elementUnder(event.clientX, event.clientY);
      if (element) {
        pin(element, event.shiftKey);
      }
    };

    // Its own function per picker: removing it must not silence another open picker.
    const swallowPress = (event: Event) => swallow(event);

    // Window capture: runs before the host's own capture listeners on document.
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointerup", onPointerUp, true);
    for (const type of SWALLOWED_EVENTS) {
      window.addEventListener(type, swallowPress, true);
    }
    return () => {
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointerup", onPointerUp, true);
      for (const type of SWALLOWED_EVENTS) {
        window.removeEventListener(type, swallowPress, true);
      }
    };
  }, [aimAt, pin, pinnedRef]);
}
