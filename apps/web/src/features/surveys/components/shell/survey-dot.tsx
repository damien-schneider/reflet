import { cn } from "@ctrl-ui/react/lib/cn";
import type { StatusTone } from "@/features/surveys/lib/survey-status";

const DOT_CLASS: Record<StatusTone, string> = {
  active: "bg-olive",
  closed: "bg-free",
  draft: "inset-ring-free inset-ring-2",
  over: "bg-free",
  paused: "bg-slow",
  waiting: "inset-ring-olive inset-ring-2",
};

/** The state at a glance. The word is always written next to it. */
export function SurveyDot({ tone }: { tone: StatusTone }) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-2 shrink-0 rounded-full", DOT_CLASS[tone])}
    />
  );
}
