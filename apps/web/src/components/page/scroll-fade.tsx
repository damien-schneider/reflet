import { cn } from "@ctrl-ui/react/lib/cn";

const EDGE_CLASS = {
  bottom: "bottom-0 h-10 bg-linear-to-t from-background to-transparent",
  top: "top-0 h-20 bg-linear-to-b from-background from-50% to-transparent",
} as const;

interface ScrollFadeProps {
  /** Layout only, to move the fade off the edge it sits on. */
  className?: string;
  edge: keyof typeof EDGE_CLASS;
}

/**
 * Content dissolves under a floating bar instead of meeting a line. The parent
 * is positioned and this sits between the scroller and the bar.
 */
export function ScrollFade({ className, edge }: ScrollFadeProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute start-0 end-2",
        EDGE_CLASS[edge],
        className
      )}
      data-edge={edge}
    />
  );
}
