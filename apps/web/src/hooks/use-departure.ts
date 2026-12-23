"use client";

import { useEffect, useEffectEvent } from "react";
import { onDeparture } from "@/lib/departure";

/**
 * For a dialog that lives outside the pages: it hears that somebody went to
 * another one while it was open, by the way back of the browser for example.
 */
export function useDeparture(isOpen: boolean, onLeave: () => void): void {
  const leave = useEffectEvent(onLeave);
  useEffect(() => (isOpen ? onDeparture(() => leave()) : undefined), [isOpen]);
}
