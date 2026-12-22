import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { formatCount, votesText } from "@/components/request/vote/format-count";
import { LiftArrow } from "@/components/request/vote/lift-arrow";

interface LiftMarkProps {
  className?: string;
  count: number;
  isVoted?: boolean;
}

/** The vote count where you can read it but not vote: cards, comparisons. */
export function LiftMark({ className, count, isVoted = false }: LiftMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <LiftArrow className="size-4 shrink-0" isVoted={isVoted} />
      <Text aria-hidden="true" as="span" numeric tone="muted">
        {formatCount(count)}
      </Text>
      <span className="sr-only">{votesText(count)}</span>
    </span>
  );
}
