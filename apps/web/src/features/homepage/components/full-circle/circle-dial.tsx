import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { PersonMark } from "@/components/brand/person-mark";
import {
  CIRCLE_RESULT,
  CIRCLE_STATIONS,
} from "@/features/homepage/components/full-circle/circle-stations";

const MINUTES = Array.from({ length: 60 }, (_, minute) => minute);
/** Quarter turns the request has travelled, and what is left of the arc. */
const ARC_CLASS = [
  "[stroke-dashoffset:1]",
  "[stroke-dashoffset:0.75]",
  "[stroke-dashoffset:0.5]",
  "[stroke-dashoffset:0.25]",
  "[stroke-dashoffset:0]",
] as const;
const TURN_CLASS = [
  "rotate-0",
  "rotate-90",
  "rotate-180",
  "rotate-270",
  "rotate-360",
] as const;
const MOVE_CLASS =
  "duration-900 ease-[cubic-bezier(0.5,0,0.2,1)] motion-reduce:transition-none";

interface CircleDialProps {
  /** 0 to 3 for a station, 4 once the request is back where it started. */
  position: number;
}

/**
 * The ring starts and ends with the person who asked, top left. The request
 * travels clockwise and she turns green when the answer reaches her.
 */
export function CircleDial({ position }: CircleDialProps) {
  const isBack = position >= CIRCLE_STATIONS.length;
  const shown = CIRCLE_STATIONS[position] ?? CIRCLE_RESULT;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-160">
      <div className="bg-card shadow-raised absolute inset-[1.5%] rounded-full" />
      <div className="bg-background absolute inset-[7.5%] rounded-full" />
      <svg
        aria-hidden="true"
        className="absolute inset-0"
        viewBox="-320 -320 640 640"
      >
        <g transform="rotate(-45)">
          {MINUTES.map((minute) => (
            <line
              className="stroke-free"
              key={minute}
              strokeWidth="1.5"
              transform={`rotate(${minute * 6})`}
              y1="-262"
              y2={minute % 15 === 0 ? "-240" : "-252"}
            />
          ))}
          <circle
            className={cn(
              "stroke-olive fill-none transition-[stroke-dashoffset] [stroke-dasharray:1]",
              MOVE_CLASS,
              ARC_CLASS[position]
            )}
            pathLength="1"
            r="291"
            strokeLinecap="round"
            strokeWidth="5"
            transform="rotate(-90)"
          />
          <g
            className={cn(
              "origin-center transition-[rotate]",
              MOVE_CLASS,
              TURN_CLASS[position]
            )}
          >
            <circle
              className={cn(
                "stroke-card transition-[opacity] duration-(--duration-slow)",
                "fill-olive",
                isBack && "opacity-0"
              )}
              cy="-291"
              r="10"
              strokeWidth="4"
            />
          </g>
        </g>
      </svg>
      <span className="bg-card absolute top-[14.6%] left-[14.6%] flex -translate-1/2 items-center justify-center rounded-full p-1.5">
        <PersonMark
          className="size-9 sm:size-11"
          facing={135}
          tone={isBack ? "told" : "asker"}
        />
      </span>
      <div className="absolute inset-[15%] flex flex-col items-center justify-center text-center">
        <div
          className="fade-in-0 animate-in text-title flex flex-col items-center gap-3 duration-(--duration-slow) motion-reduce:animate-none"
          key={shown.figure + shown.figureNote}
        >
          <Text
            as="p"
            className="whitespace-nowrap [--text-display--letter-spacing:-0.045em] [--text-display:clamp(3.5rem,1.2rem+9.5vw,7rem)]"
            numeric
            size="display"
          >
            {shown.figure}
          </Text>
          <Text as="p" size="heading-4" tone="muted" weight="normal">
            {shown.figureNote}
          </Text>
        </div>
      </div>
    </div>
  );
}
