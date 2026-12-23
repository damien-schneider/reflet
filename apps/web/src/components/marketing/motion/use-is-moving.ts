"use client";

import type { RefObject } from "react";
import { useEffect, useState } from "react";
import { observeMotionVisibility } from "@/components/marketing/motion/observe-motion-visibility";

/** True while `target` is on screen and its visitor does not mind motion. */
export function useIsMoving(target: RefObject<Element | null>) {
  const [isMoving, setIsMoving] = useState(false);

  useEffect(
    () =>
      target.current
        ? observeMotionVisibility(target.current, (mode) =>
            setIsMoving(mode === "moving")
          )
        : undefined,
    [target]
  );

  return isMoving;
}
