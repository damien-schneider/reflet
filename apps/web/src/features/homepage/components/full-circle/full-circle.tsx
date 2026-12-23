"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useRef, useState } from "react";
import { useSequence } from "@/components/marketing/motion/use-sequence";
import { CircleDial } from "@/features/homepage/components/full-circle/circle-dial";
import { CircleProof } from "@/features/homepage/components/full-circle/circle-proof";
import { CIRCLE_STATIONS } from "@/features/homepage/components/full-circle/circle-stations";

const STATION_INTERVAL_MS = 1100;

/** Reading order goes round the clock, so do the places on a wide screen. */
const PLACE_CLASS = [
  "xl:col-start-1 xl:row-start-1 xl:self-start xl:pt-28",
  "xl:col-start-3 xl:row-start-1 xl:self-start xl:pt-28",
  "xl:col-start-3 xl:row-start-2 xl:self-start xl:pt-6",
  "xl:col-start-1 xl:row-start-2 xl:self-start xl:pt-6",
] as const;

/** Follow one request round the ring, or point at a station to go there. */
export function FullCircle() {
  const ring = useRef<HTMLDivElement>(null);
  const { finish, step } = useSequence(ring, {
    intervalMs: STATION_INTERVAL_MS,
    steps: CIRCLE_STATIONS.length,
  });
  const [picked, setPicked] = useState<number | null>(null);
  const position = picked ?? step;
  const pick = (station: number | null) => {
    finish();
    setPicked(station);
  };

  return (
    <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,33rem)_minmax(0,1fr)] xl:grid-rows-2 xl:gap-y-0 min-[88rem]:grid-cols-[minmax(0,1fr)_minmax(0,40rem)_minmax(0,1fr)]">
      <div
        className="sm:col-span-2 xl:col-span-1 xl:col-start-2 xl:row-span-2 xl:row-start-1"
        ref={ring}
      >
        <CircleDial position={position} />
      </div>
      <ol className="contents">
        {CIRCLE_STATIONS.map((station, index) => (
          <li
            className={cn(
              "flex flex-col items-start gap-3",
              PLACE_CLASS[index]
            )}
            key={station.name}
          >
            <Button
              aria-pressed={picked === index}
              className="-ml-4.5"
              onBlur={() => pick(null)}
              onClick={() => pick(index)}
              onFocus={() => pick(index)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  pick(index);
                }
              }}
              onPointerLeave={() => pick(null)}
              size="lg"
              variant="ghost"
            >
              <Text size="heading-3">{station.name}</Text>
              <Text numeric size="body" tone="muted" weight="normal">
                {station.time}
              </Text>
            </Button>
            <Text as="p" className="max-w-sm" tone="muted">
              {station.copy}
            </Text>
            <CircleProof station={station.name} />
          </li>
        ))}
      </ol>
    </div>
  );
}
