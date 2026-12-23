"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";

/** The flag sits right under a title: its touch area grows down, never over
    the title. */
const TOUCH_AREA = "after:top-0 after:-translate-x-1/2 after:translate-y-0";

interface SimilarFlagProps {
  className?: string;
  /** Opens the comparison. Without it the flag is text. */
  onCompare?: () => void;
  /** The request this one resembles. */
  title: string;
}

export function SimilarFlag({ className, onCompare, title }: SimilarFlagProps) {
  const label = (
    <Text
      as="span"
      className="min-w-0 truncate"
      size="caption"
      tone="warning"
      weight="medium"
    >
      Looks like {title}
    </Text>
  );
  if (!onCompare) {
    return (
      <span className={cn("inline-flex min-w-0", className)}>{label}</span>
    );
  }
  return (
    <Button
      aria-label={`Looks like ${title}. Compare them.`}
      className={cn("max-w-full min-w-0 shrink", TOUCH_AREA, className)}
      onClick={onCompare}
      size="xs"
      variant="link"
    >
      {label}
    </Button>
  );
}
