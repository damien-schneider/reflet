"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/components/marketing/motion/use-motion-preference";

/**
 * Counts people in at the pace the crowd shows them, from the first one to
 * `total`. A later change of `total` shows at once.
 */
export function useArrivals(total: number, intervalMs: number) {
  const prefersStill = useMotionPreference();
  const [arrived, setArrived] = useState(1);
  const startedAt = useRef<number>(null);
  const isComing = arrived < total;
  useEffect(() => {
    if (!isComing || prefersStill) {
      return;
    }
    const start = startedAt.current ?? performance.now();
    startedAt.current = start;
    const timer = setInterval(() => {
      setArrived(1 + Math.floor((performance.now() - start) / intervalMs));
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, isComing, prefersStill]);
  return prefersStill ? total : Math.min(arrived, total);
}
