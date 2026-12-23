"use client";

import { useEffect, useRef } from "react";
import { observeReflection } from "@/components/marketing/reflection/observe-reflection";

/** The headline mirrored in water: "reflet" is French for a reflection. */
export function ClosingReflection({ sourceId }: { sourceId: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const source = document.getElementById(sourceId);
    if (!(canvas.current && source)) {
      return;
    }
    return observeReflection(canvas.current, source);
  }, [sourceId]);
  return (
    <div aria-hidden="true" className="h-36 sm:h-52 lg:h-65">
      <canvas className="block size-full" ref={canvas} />
    </div>
  );
}
