import { cn } from "@ctrl-ui/react/lib/cn";

const ARROW_PATH =
  "M10 4.5l6.25 9c-2.05-0.9-4.15-1.35-6.25-1.35-2.1 0-4.2 0.45-6.25 1.35z";
const GROUND_PATH = "M6.25 16.25a3.75 1.1 0 1 0 7.5 0 3.75 1.1 0 1 0-7.5 0z";

interface LiftArrowProps {
  className?: string;
  /** Reacts to the hover and press of the closest `group/lift`. */
  isInteractive?: boolean;
  isVoted: boolean;
}

/** Lies on the ground until you vote, then floats above its own shadow. */
export function LiftArrow({
  className,
  isInteractive = false,
  isVoted,
}: LiftArrowProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("overflow-visible", className)}
      viewBox="0 0 20 20"
    >
      <path
        className={cn(
          "ease-standard origin-center fill-current transition-opacity duration-(--duration-base) [transform-box:fill-box]",
          isVoted ? "opacity-22" : "opacity-0",
          isInteractive &&
            (isVoted
              ? "group-hover/lift:opacity-12"
              : "group-hover/lift:opacity-14")
        )}
        d={GROUND_PATH}
      />
      <path
        className={cn(
          "stroke-current stroke-[1.6] transition-[translate,fill,color] duration-(--duration-base) ease-[cubic-bezier(0.34,1.56,0.64,1)] [stroke-linejoin:round] motion-reduce:transition-none",
          isVoted
            ? "text-foreground -translate-y-[2.5px] fill-current"
            : "text-muted-foreground fill-transparent",
          isInteractive && "group-active/lift:translate-y-px",
          isInteractive &&
            !isVoted &&
            "group-hover/lift:text-foreground group-hover/lift:-translate-y-[2.5px]",
          isInteractive && isVoted && "group-hover/lift:-translate-y-[1.25px]"
        )}
        d={ARROW_PATH}
      />
    </svg>
  );
}
