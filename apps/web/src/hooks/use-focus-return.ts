import type { RefObject } from "react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { hasLostFocus } from "@/lib/typing-target";

/** The page after a move to it, a pane, a title: Tab does not stop there. */
const isPlace = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement &&
  element !== document.body &&
  element.tabIndex < 0;

/**
 * For a menu or a dialog that a key can open. A popup gives the focus back to
 * what had it, but a key works on the page itself too. There the popup looks
 * for the first control: a link that leaves the page. This goes to `buttonRef`,
 * or back to the page.
 */
export function useFocusReturn(
  isOpen: boolean,
  buttonRef?: RefObject<HTMLElement | null>
): void {
  const placeRef = useRef<HTMLElement | null>(null);

  // Before the popup takes the focus.
  useLayoutEffect(() => {
    if (isOpen) {
      const { activeElement } = document;
      placeRef.current = isPlace(activeElement) ? activeElement : null;
    }
  }, [isOpen]);

  // When it closes, before it is gone: it leaves a focus that has moved alone.
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    return () => {
      if (placeRef.current && hasLostFocus()) {
        const target = buttonRef?.current ?? placeRef.current;
        target.focus({ preventScroll: true });
      }
    };
  }, [buttonRef, isOpen]);
}
