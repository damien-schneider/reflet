import type { MouseEvent, RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { listenOnPageAndWidget, listenToKeydown } from "../widget-events";

/** Opens toward the half of the window that has room. */
function placementFor(summary: DOMRect): "above" | "below" {
  return summary.bottom < window.innerHeight / 2 ? "below" : "above";
}

/** Closes the open popover on a press outside it or on Escape, which then never reaches the panel behind. */
function useDetailsDismissal({
  close,
  detailsRef,
  hide,
}: {
  close: () => void;
  detailsRef: RefObject<HTMLDetailsElement | null>;
  hide: () => void;
}) {
  useEffect(() => {
    const dismissOutside = (event: Event) => {
      const details = detailsRef.current;
      if (details?.open && !event.composedPath().includes(details)) {
        close();
      }
    };
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !detailsRef.current?.open) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      hide();
    };
    const stopOutsidePress = listenOnPageAndWidget(detailsRef.current, {
      listener: dismissOutside,
      type: "pointerdown",
    });
    const stopListeningToKeys = listenToKeydown(
      detailsRef.current,
      dismissWithEscape,
      true
    );
    return () => {
      stopOutsidePress();
      stopListeningToKeys();
    };
  }, [close, detailsRef, hide]);
}

export function useDetailsPopover() {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState("above");
  const [anchorLeft, setAnchorLeft] = useState(0);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const summaryRef = useRef<HTMLElement>(null);

  const anchorToSummary = useCallback(() => {
    const bounds = summaryRef.current?.getBoundingClientRect();
    if (bounds) {
      setAnchorLeft(bounds.left);
      setPlacement(placementFor(bounds));
    }
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const hide = useCallback(() => {
    setOpen(false);
    summaryRef.current?.focus();
  }, []);
  useDetailsDismissal({ close, detailsRef, hide });

  useEffect(() => {
    const reposition = () => {
      if (detailsRef.current?.open) {
        anchorToSummary();
      }
    };
    window.addEventListener("resize", reposition);
    return () => window.removeEventListener("resize", reposition);
  }, [anchorToSummary]);

  const show = () => {
    anchorToSummary();
    setOpen(true);
  };
  return {
    anchorLeft,
    detailsProps: { "data-placement": placement, open, ref: detailsRef },
    hide,
    show,
    summaryProps: {
      onClick: (event: MouseEvent<HTMLElement>) => {
        event.preventDefault();
        if (open) {
          setOpen(false);
        } else {
          show();
        }
      },
      ref: summaryRef,
    },
  };
}
