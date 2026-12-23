import type { RefObject } from "react";
import { useEffect } from "react";
import { matchesHotkey } from "../keyboard";
import { listenToKeydown, startsInWidget } from "../widget-events";
import { AIM_KEYS, stepAim } from "./element-walk";
import { swallow } from "./use-pointer-aim";

interface KeyboardAim {
  aimAt: (element: Element) => void;
  /** The aimed element, updated at once so held-down keys keep walking. */
  aimRef: RefObject<Element | null>;
  onCancel: () => void;
  /** ⌘C on the aimed element, when copying is offered. */
  onCopy?: (element: Element, note: string) => void;
  pickerRef: RefObject<HTMLElement | null>;
  pin: (element: Element, wantsCode: boolean) => void;
  pinnedRef: RefObject<boolean>;
  unpin: () => void;
}

/** Tab and the arrows walk the page, Enter pins, Escape unpins and then cancels. */
export function useKeyboardAim({
  aimAt,
  aimRef,
  onCancel,
  onCopy,
  pickerRef,
  pin,
  pinnedRef,
  unpin,
}: KeyboardAim) {
  useEffect(() => {
    const copyAimed = (event: KeyboardEvent): boolean => {
      const aimed = aimRef.current;
      if (!(onCopy && aimed && matchesHotkey(event, "mod+c"))) {
        return false;
      }
      swallow(event);
      onCopy(aimed, "");
      return true;
    };

    const moveAim = (event: KeyboardEvent) => {
      const next = stepAim(aimRef.current, event.key, event.shiftKey);
      if (next) {
        next.scrollIntoView({ block: "nearest", inline: "nearest" });
        aimRef.current = next;
        aimAt(next);
      }
    };

    const aimWithKey = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        swallow(event);
        if (aimRef.current) {
          pin(aimRef.current, event.shiftKey);
        }
      } else if (AIM_KEYS.includes(event.key)) {
        swallow(event);
        moveAim(event);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing) {
        return;
      }
      if (event.key === "Escape") {
        swallow(event);
        if (pinnedRef.current) {
          unpin();
        } else {
          onCancel();
        }
        return;
      }
      if (pinnedRef.current || startsInWidget(event) || copyAimed(event)) {
        return;
      }
      aimWithKey(event);
    };

    return listenToKeydown(pickerRef.current, onKeyDown, true);
  }, [aimAt, aimRef, onCancel, onCopy, pickerRef, pin, pinnedRef, unpin]);
}
