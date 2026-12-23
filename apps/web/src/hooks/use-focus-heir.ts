import type { FocusEvent } from "react";
import { useEffect, useEffectEvent, useRef } from "react";
import { overlayAround } from "@/lib/typing-target";

/** Those who know better go first: a closing dialog finds its button again. */
const GRACE_MS = 100;

interface Held {
  element: Element;
  /** The dialog or menu of the place that it is in. */
  overlay: Element | null;
  place: Element;
}

const isGone = (held: Held | null): held is Held =>
  held !== null && !(held.element.isConnected || held.overlay?.isConnected);

/** Where nobody put it: around the place, or behind the sheet that it is on. */
const isNowhere = (place: Element): boolean => {
  const { activeElement, body } = document;
  if (activeElement === body || activeElement?.contains(place)) {
    return true;
  }
  return overlayAround(place) !== null && overlayAround(activeElement) === null;
};

/**
 * "Publish now" goes away because somebody pressed it, and takes the focus with
 * it: a screen reader falls silent and Tab starts over. Give the result to the
 * element around such buttons. What `findHeir` finds then gets the focus, unless
 * it is somewhere else already. A button that only waits needs none of this: it
 * keeps the focus with `focusableWhenDisabled`.
 */
export function useFocusHeir(findHeir: () => HTMLElement | null) {
  const heldRef = useRef<Held | null>(null);

  const passOn = useEffectEvent(() => {
    const held = heldRef.current;
    if (!isGone(held)) {
      return;
    }
    const isFree = isNowhere(held.place);
    const heir = isFree ? findHeir() : null;
    if (heir || !isFree) {
      heldRef.current = null;
    }
    // Last: the heir is the next one to be held.
    heir?.focus({ preventScroll: true });
  });

  useEffect(() => {
    let timer: number | undefined;
    const observer = new MutationObserver(() => {
      if (timer === undefined && isGone(heldRef.current)) {
        timer = window.setTimeout(() => {
          timer = undefined;
          passOn();
        }, GRACE_MS);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return {
    /** React says nothing when it removes the element, only when people leave. */
    onBlur: () => {
      heldRef.current = null;
    },
    onFocus: ({ currentTarget, target }: FocusEvent<HTMLElement>) => {
      const overlay = overlayAround(target);
      heldRef.current = {
        element: target,
        overlay: overlay?.contains(currentTarget) ? null : overlay,
        place: currentTarget,
      };
    },
  };
}
