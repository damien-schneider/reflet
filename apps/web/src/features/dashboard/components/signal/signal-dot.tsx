import { cn } from "@ctrl-ui/react/lib/cn";
import type { SignalTone } from "@/features/dashboard/lib/navigation/waiting";

const TONE_CLASS = {
  down: "bg-down",
  live: "bg-olive",
  slow: "bg-slow",
  waiting: "bg-ochre",
} as const satisfies Record<SignalTone, string>;

/** Decorative: the words next to it, or in the tip, say what it means. */
export function SignalDot({
  className,
  tone,
}: {
  /** Layout only. */
  className?: string;
  tone: SignalTone;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "animate-in zoom-in-50 fade-in size-1.5 shrink-0 rounded-full duration-200 motion-reduce:animate-none",
        TONE_CLASS[tone],
        className
      )}
      data-signal={tone}
    />
  );
}
