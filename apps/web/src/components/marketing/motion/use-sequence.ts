"use client";

import type { RefObject } from "react";
import { useEffect, useState } from "react";
import {
  REDUCED_MOTION_QUERY,
  useMotionPreference,
} from "@/components/marketing/motion/use-motion-preference";

/** Starts a little after the first line is on screen. */
const START_MARGIN = "0px 0px -30% 0px";

interface SequenceOptions {
  intervalMs: number;
  steps: number;
}

/**
 * Plays `steps` steps once, when `target` scrolls into view. The server and
 * visitors who want less motion get the finished picture straight away.
 */
export function useSequence(
  target: RefObject<Element | null>,
  { intervalMs, steps }: SequenceOptions
) {
  const prefersStill = useMotionPreference();
  const [step, setStep] = useState(steps);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    const element = target.current;
    if (!element || window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      return;
    }
    let isRewound = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const isInView = entries.at(-1)?.isIntersecting ?? false;
        if (isInView) {
          observer.disconnect();
          if (isRewound) {
            setIsRunning(true);
          }
        } else if (!isRewound) {
          isRewound = true;
          setStep(0);
        }
      },
      { rootMargin: START_MARGIN }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);

  useEffect(() => {
    if (!isRunning) {
      return;
    }
    if (step >= steps) {
      setIsRunning(false);
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), intervalMs);
    return () => clearTimeout(timer);
  }, [intervalMs, isRunning, step, steps]);

  return {
    finish() {
      setIsRunning(false);
      setStep(steps);
    },
    isRunning: isRunning && !prefersStill,
    play() {
      if (prefersStill) {
        return;
      }
      setStep(0);
      setIsRunning(true);
    },
    step: prefersStill ? steps : step,
  };
}
