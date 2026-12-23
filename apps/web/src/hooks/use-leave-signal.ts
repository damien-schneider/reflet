"use client";

import { useEffect, useRef } from "react";
import { onDeparture } from "@/lib/departure";

/**
 * For a slow answer that would save something or open a page. Take the signal
 * before you wait: it is aborted once the person closed the dialog (`isOpen`)
 * or chose another page. A form that is replaced on the same page did not lose
 * anybody, so that does not count.
 */
export function useLeaveSignal(isOpen = true): () => AbortSignal {
  const visitRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isOpen) {
      visitRef.current?.abort();
    }
  }, [isOpen]);

  return () => {
    let visit = visitRef.current;
    if (!visit || visit.signal.aborted) {
      const controller = new AbortController();
      onDeparture(() => controller.abort());
      visitRef.current = controller;
      visit = controller;
    }
    return visit.signal;
  };
}
