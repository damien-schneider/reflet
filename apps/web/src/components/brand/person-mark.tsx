import { cn } from "@ctrl-ui/react/lib/cn";
import {
  PERSON_MARK,
  PERSON_MARK_EXTENT,
  SHOULDER_PATH,
} from "@/components/brand/person-mark-geometry";

const SHOULDER_CLASS = {
  asker: "stroke-slow",
  dark: "stroke-title",
  light: "stroke-free",
  mid: "stroke-faint",
  told: "stroke-olive",
} as const;

export type PersonTone = keyof typeof SHOULDER_CLASS;

const VIEW_BOX = [
  -PERSON_MARK_EXTENT,
  -PERSON_MARK_EXTENT,
  PERSON_MARK_EXTENT * 2,
  PERSON_MARK_EXTENT * 2,
]
  .map((value) => value.toFixed(3))
  .join(" ");

interface PersonMarkProps {
  className?: string;
  /** Clockwise degrees from "looking up". */
  facing?: number;
  tone?: PersonTone;
}

export function PersonMark({
  className,
  facing = 0,
  tone = "mid",
}: PersonMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-5 shrink-0", className)}
      viewBox={VIEW_BOX}
    >
      <g transform={`rotate(${facing})`}>
        <path
          className={cn(
            "fill-none transition-[stroke] duration-(--duration-slow)",
            SHOULDER_CLASS[tone]
          )}
          d={SHOULDER_PATH}
          strokeLinecap="round"
          strokeWidth={PERSON_MARK.shoulderWidth}
        />
        <circle
          className="fill-title"
          cy={-PERSON_MARK.headOffset}
          r={PERSON_MARK.headRadius}
        />
      </g>
    </svg>
  );
}
