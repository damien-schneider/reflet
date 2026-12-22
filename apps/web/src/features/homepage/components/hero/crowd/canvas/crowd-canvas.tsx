"use client";

import type { RefObject } from "react";
import { useEffect, useEffectEvent, useRef } from "react";
import { observeCrowd } from "@/features/homepage/components/hero/crowd/canvas/observe-crowd";
import type { CrowdScene } from "@/features/homepage/components/hero/crowd/crowd-choreography";

interface CrowdCanvasProps {
  isPaused: boolean;
  onPick: (person: number) => void;
  /** The positioned element the crowd fills and leaves room in. */
  room: RefObject<HTMLElement | null>;
  scene: CrowdScene;
}

export function CrowdCanvas({
  isPaused,
  onPick,
  room,
  scene,
}: CrowdCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const crowd = useRef<ReturnType<typeof observeCrowd>>(null);
  const pick = useEffectEvent(onPick);

  useEffect(() => {
    if (!(canvas.current && room.current)) {
      return;
    }
    const observed = observeCrowd(canvas.current, room.current, pick);
    crowd.current = observed;
    return () => {
      crowd.current = null;
      observed?.dispose();
    };
  }, [room]);

  useEffect(() => crowd.current?.show(scene), [scene]);
  useEffect(() => crowd.current?.setRipples(!isPaused), [isPaused]);

  return (
    <div
      aria-hidden="true"
      className="fade-in-0 animate-in absolute inset-0 duration-300 motion-reduce:animate-none"
    >
      <canvas
        className="absolute inset-0 size-full data-over-person:cursor-pointer"
        ref={canvas}
      />
    </div>
  );
}
