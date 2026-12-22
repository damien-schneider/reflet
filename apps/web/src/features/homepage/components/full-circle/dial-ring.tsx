import { cn } from "@ctrl-ui/react/lib/cn";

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

interface DialRingProps {
  isBack: boolean;
  position: number;
}

/** The minutes of a clock, and the request on its way round them. */
export function DialRing({ isBack, position }: DialRingProps) {
  return (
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
  );
}
