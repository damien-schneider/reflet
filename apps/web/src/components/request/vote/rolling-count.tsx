"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { useState } from "react";
import { formatCount } from "@/components/request/vote/format-count";

interface Roll {
  current: number;
  isGoingUp: boolean;
  previous: number | null;
}

/** The number moves the way the vote moved. It never animates on load. */
export function RollingCount({ count }: { count: number }) {
  const [roll, setRoll] = useState<Roll>({
    current: count,
    isGoingUp: true,
    previous: null,
  });
  if (roll.current !== count) {
    setRoll({
      current: count,
      isGoingUp: count > roll.current,
      previous: roll.current,
    });
  }
  const isRolling = roll.previous !== null;
  return (
    <span className="grid overflow-clip [overflow-clip-margin:1px]">
      {roll.previous === null ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "fade-out-0 animate-out fill-mode-forwards ease-emphasized col-start-1 row-start-1 duration-(--duration-base) motion-reduce:hidden",
            roll.isGoingUp ? "slide-out-to-top-3" : "slide-out-to-bottom-3"
          )}
          key={`out-${roll.previous}`}
          onAnimationEnd={() => setRoll({ ...roll, previous: null })}
        >
          {formatCount(roll.previous)}
        </span>
      )}
      <span
        className={cn(
          "col-start-1 row-start-1",
          isRolling &&
            "fade-in-0 animate-in ease-emphasized duration-(--duration-base) motion-reduce:animate-none",
          isRolling &&
            (roll.isGoingUp ? "slide-in-from-bottom-3" : "slide-in-from-top-3")
        )}
        key={roll.current}
      >
        {formatCount(roll.current)}
      </span>
    </span>
  );
}
