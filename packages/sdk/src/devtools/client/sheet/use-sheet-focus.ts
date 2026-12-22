import type { RefObject } from "react";
import { useLayoutEffect, useRef } from "react";
import { focusedElementAround } from "../focused-element";

const ROOT_FOCUS_SELECTOR =
  '[role="tab"][aria-selected="true"], .dt-sheet-title';

/** Takes focus over from an opener the sheet hides, and gives it back when the sheet closes. */
export function useSheetFocus(rootRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    const opener = root ? focusedElementAround(root) : null;
    const isOpenerHidden =
      opener instanceof HTMLElement &&
      typeof opener.checkVisibility === "function" &&
      !opener.checkVisibility({ visibilityProperty: true });
    if (isOpenerHidden) {
      root
        ?.querySelector<HTMLElement>(
          '[role="tab"][aria-selected="true"], .dt-sheet-back, .dt-sheet-title'
        )
        ?.focus({ preventScroll: true });
    }
    return () => {
      // The bar stays hidden until the sheet is out of the DOM.
      queueMicrotask(() => {
        if (opener instanceof HTMLElement && opener.isConnected) {
          opener.focus({ preventScroll: true });
        }
      });
    };
  }, [rootRef]);
}

function nestedViewStart(root: HTMLElement): HTMLElement | null {
  return (
    root.querySelector<HTMLElement>(".dt-sheet-body h2") ??
    root.querySelector<HTMLElement>(".dt-sheet-body")
  );
}

/** Lands keyboard users at the top of the view they moved to, never on a control that changed meaning. */
export function useFocusOnNavigation(
  rootRef: RefObject<HTMLElement | null>,
  placeId: string | null
) {
  const shownPlaceId = useRef(placeId);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (shownPlaceId.current === placeId || !root) {
      return;
    }
    shownPlaceId.current = placeId;
    const body = root.querySelector<HTMLElement>(".dt-sheet-body");
    if (body) {
      body.scrollTop = 0;
    }
    const target =
      placeId === null
        ? root.querySelector<HTMLElement>(ROOT_FOCUS_SELECTOR)
        : nestedViewStart(root);
    target?.focus({ preventScroll: true });
  }, [placeId, rootRef]);
}
