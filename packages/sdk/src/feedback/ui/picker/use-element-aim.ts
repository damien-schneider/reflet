import type { RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { describeElement, describeRegion } from "../../core/element-selector";
import {
  getFiberFromNode,
  resolveComponentStack,
} from "../../core/react-source";
import { useKeyboardAim } from "./use-keyboard-aim";
import { usePointerAim } from "./use-pointer-aim";

export interface AimedElement {
  componentName?: string;
  element: Element;
  label: string;
  rect: DOMRect;
  region?: string;
}

function describeAim(element: Element): AimedElement {
  return {
    componentName: resolveComponentStack(getFiberFromNode(element))[0],
    element,
    label: describeElement(element),
    rect: element.getBoundingClientRect(),
    region: describeRegion(element),
  };
}

function remeasured(aimed: AimedElement | null): AimedElement | null {
  return aimed && { ...aimed, rect: aimed.element.getBoundingClientRect() };
}

/** The element being pointed at, then the one pinned for a note. Both follow the page as it scrolls. */
export function useElementAim({
  onCancel,
  onCopy,
  onInspect,
  pickerRef,
}: {
  onCancel: () => void;
  onCopy?: (element: Element, note: string) => void;
  onInspect?: (element: Element) => void;
  pickerRef: RefObject<HTMLElement | null>;
}) {
  const [target, setTarget] = useState<AimedElement | null>(null);
  const [pinned, setPinned] = useState<AimedElement | null>(null);
  const aimRef = useRef<Element | null>(null);
  const pinnedRef = useRef(false);

  useEffect(() => {
    pinnedRef.current = pinned !== null;
  }, [pinned]);

  useEffect(() => {
    aimRef.current = target?.element ?? null;
  }, [target]);

  const aimAt = useCallback((element: Element) => {
    setTarget((current) =>
      current?.element === element ? remeasured(current) : describeAim(element)
    );
  }, []);
  const pin = useCallback(
    (element: Element, wantsCode: boolean) => {
      if (wantsCode && onInspect) {
        onInspect(element);
      } else {
        setPinned(describeAim(element));
      }
    },
    [onInspect]
  );
  const unpin = useCallback(() => setPinned(null), []);

  usePointerAim({ aimAt, pin, pinnedRef });
  useKeyboardAim({
    aimAt,
    aimRef,
    onCancel,
    onCopy,
    pickerRef,
    pin,
    pinnedRef,
    unpin,
  });

  useEffect(() => {
    const onScroll = () => {
      setTarget(remeasured);
      setPinned(remeasured);
    };
    window.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () => window.removeEventListener("scroll", onScroll, true);
  }, []);

  return { pinned, target, unpin };
}
