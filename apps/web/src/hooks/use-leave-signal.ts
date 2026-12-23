"use client";

import { useEffect, useRef } from "react";

interface Visit {
  controller: AbortController;
  pathname: string;
}

/**
 * For a slow answer that would save something or open a page. Take the signal
 * before you wait: it is aborted once the person closed the dialog (`isOpen`)
 * or went to another page. A form that is replaced on the same page did not
 * lose anybody, so that does not count.
 */
export function useLeaveSignal(isOpen = true): () => AbortSignal {
  const visitRef = useRef<Visit | null>(null);

  useEffect(() => {
    if (!isOpen) {
      visitRef.current?.controller.abort();
    }
  }, [isOpen]);

  useEffect(
    () => () => {
      const visit = visitRef.current;
      if (visit && visit.pathname !== window.location.pathname) {
        visit.controller.abort();
      }
    },
    []
  );

  return () => {
    let visit = visitRef.current;
    if (!visit || visit.controller.signal.aborted) {
      visit = {
        controller: new AbortController(),
        pathname: window.location.pathname,
      };
      visitRef.current = visit;
    }
    return visit.controller.signal;
  };
}
