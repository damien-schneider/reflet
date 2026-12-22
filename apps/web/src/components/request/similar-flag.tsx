"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";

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
      className={cn("max-w-full min-w-0 shrink", className)}
      onClick={onCompare}
      size="xs"
      variant="link"
    >
      {label}
    </Button>
  );
}
