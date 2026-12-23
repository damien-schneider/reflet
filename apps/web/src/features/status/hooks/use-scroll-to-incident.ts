"use client";

import { useEffect } from "react";

export const incidentAnchor = (id: string) => `incident-${id}`;

/** Brings the incident a link or a day points at into view, once it is drawn. */
export function useScrollToIncident(
  incidentId: string | null,
  isReady: boolean
) {
  useEffect(() => {
    if (incidentId && isReady) {
      const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)");
      document.getElementById(incidentAnchor(incidentId))?.scrollIntoView({
        behavior: isCalm.matches ? "auto" : "smooth",
        block: "center",
      });
    }
  }, [incidentId, isReady]);
}
