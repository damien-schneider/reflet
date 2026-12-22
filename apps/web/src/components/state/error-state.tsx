"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { ArrowClockwise } from "@phosphor-icons/react";
import { EmptyState } from "@/components/state/empty-state";

interface ErrorStateProps {
  /** Layout only. */
  className?: string;
  /** What the reader can count on, e.g. "Your draft is safe." */
  description?: React.ReactNode;
  onRetry: () => void;
  /** What happened, e.g. "Couldn’t load the requests". */
  title: string;
}

export function ErrorState({
  className,
  description = "Check your connection, then try again.",
  onRetry,
  title,
}: ErrorStateProps) {
  return (
    <div className={className} role="alert">
      <EmptyState
        action={
          <Button onClick={onRetry} variant="surface">
            <ArrowClockwise aria-hidden="true" />
            Try again
          </Button>
        }
        className="h-full"
        description={description}
        title={title}
      />
    </div>
  );
}
