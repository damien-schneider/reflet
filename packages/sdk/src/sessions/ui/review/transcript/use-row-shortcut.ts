import { useEffect, useRef } from "react";

const TEXT_DRAG_THRESHOLD_PX = 4;
const CONTROLS = "a, button, input, select, textarea";

/** Its words can be selected, so they are not under the button that covers a row. */
function openRowAt(target: Element): void {
  if (target.closest(CONTROLS)) {
    return;
  }
  target
    .closest(".dt-openable")
    ?.querySelector<HTMLButtonElement>(":scope > .dt-open")
    ?.click();
}

/**
 * A click on the words of a row opens it, like the button beside them. That is
 * a shortcut for the pointer: keyboards and screen readers have the button.
 */
export function useRowShortcut<List extends HTMLElement>() {
  const listRef = useRef<List>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) {
      return;
    }
    let pressedAt = { x: 0, y: 0 };
    const press = ({ clientX, clientY }: MouseEvent) => {
      pressedAt = { x: clientX, y: clientY };
    };
    const release = ({ clientX, clientY, target }: MouseEvent) => {
      const moved = Math.hypot(clientX - pressedAt.x, clientY - pressedAt.y);
      if (moved <= TEXT_DRAG_THRESHOLD_PX && target instanceof Element) {
        openRowAt(target);
      }
    };
    list.addEventListener("mousedown", press);
    list.addEventListener("click", release);
    return () => {
      list.removeEventListener("mousedown", press);
      list.removeEventListener("click", release);
    };
  }, []);

  return listRef;
}
