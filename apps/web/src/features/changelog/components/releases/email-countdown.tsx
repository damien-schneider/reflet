"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useSecondsLeft } from "@/features/changelog/hooks/releases/use-seconds-left";
import { countOf } from "@/lib/count-words";

interface EmailCountdownProps {
  /** What to say once the minute is over. */
  fallback?: React.ReactNode;
  /** Admins only. */
  onUndo?: () => void;
  until: number;
}

/** The minute between "published" and the first email, with the way back. */
export function EmailCountdown({
  fallback = null,
  onUndo,
  until,
}: EmailCountdownProps) {
  const seconds = useSecondsLeft(until);
  if (seconds === 0) {
    return fallback;
  }
  return (
    <div className="relative z-1 flex flex-wrap items-center gap-x-3">
      <Text as="p" numeric size="label" tone="muted">
        <span aria-hidden="true">
          Online. The news leaves in {countOf(seconds, "second")}.
        </span>
        <span className="sr-only">
          Online. The news leaves within a minute.
        </span>
      </Text>
      {onUndo ? (
        <Button onClick={onUndo} size="xs" variant="surface">
          Undo
        </Button>
      ) : null}
    </div>
  );
}
