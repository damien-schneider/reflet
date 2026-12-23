import type { KeyboardEvent, PointerEvent, RefObject } from "react";
import { useRef } from "react";
import type { Point } from "../../../types";

const KEYBOARD_STEP = 24;
const KEY_DIRECTIONS: Record<string, Point> = {
  ArrowDown: { x: 0, y: KEYBOARD_STEP },
  ArrowLeft: { x: -KEYBOARD_STEP, y: 0 },
  ArrowRight: { x: KEYBOARD_STEP, y: 0 },
  ArrowUp: { x: 0, y: -KEYBOARD_STEP },
};

/** Props for the button that moves the root: dragged with a pointer, or nudged with the arrow keys. */
export function useMoveHandle(
  rootRef: RefObject<HTMLElement | null>,
  moveTo: (point: Point, bounds: DOMRect) => void
) {
  const gesture = useRef<Point | null>(null);
  const endGesture = () => {
    gesture.current = null;
  };

  return {
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      const direction = KEY_DIRECTIONS[event.key];
      const bounds = rootRef.current?.getBoundingClientRect();
      if (!(bounds && direction)) {
        return;
      }
      event.preventDefault();
      moveTo({ x: bounds.x + direction.x, y: bounds.y + direction.y }, bounds);
    },
    onLostPointerCapture: endGesture,
    onPointerCancel: endGesture,
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      const bounds = rootRef.current?.getBoundingClientRect();
      if (!bounds || event.button !== 0) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      gesture.current = {
        x: event.clientX - bounds.x,
        y: event.clientY - bounds.y,
      };
    },
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
      const bounds = rootRef.current?.getBoundingClientRect();
      const grab = gesture.current;
      if (
        !(
          bounds &&
          grab &&
          event.currentTarget.hasPointerCapture(event.pointerId)
        )
      ) {
        return;
      }
      moveTo({ x: event.clientX - grab.x, y: event.clientY - grab.y }, bounds);
    },
    onPointerUp: endGesture,
  };
}
