"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import type { ReactNode } from "react";

const OPEN_DELAY_MS = 400;
const CLOSE_DELAY_MS = 150;

interface PersonHoverProps {
  align?: "start" | "center" | "end";
  /**
   * Mounted only while the card is open, so a container that queries in here
   * loads nothing until somebody asks.
   */
  card: ReactNode;
  /** The avatar or the name. */
  children: ReactNode;
  className?: string;
  /** For the avatar beside a name that opens the same card: one tab stop. */
  isRedundant?: boolean;
  name: string;
  side?: "top" | "right" | "bottom" | "left";
}

/** Opens the person card on hover, tap, Enter or Space. */
export function PersonHover({
  align = "start",
  card,
  children,
  className,
  isRedundant = false,
  name,
  side = "bottom",
}: PersonHoverProps) {
  return (
    <Popover>
      <PopoverTrigger
        closeDelay={CLOSE_DELAY_MS}
        delay={OPEN_DELAY_MS}
        openOnHover
        render={
          <Button
            aria-hidden={isRedundant || undefined}
            aria-label={`About ${name}`}
            className={cn(
              "max-w-full self-start [--cui-button-foreground:var(--foreground)]",
              className
            )}
            tabIndex={isRedundant ? -1 : undefined}
            variant="link"
          />
        }
      >
        {children}
      </PopoverTrigger>
      <PopoverContent
        align={align}
        aria-label={`About ${name}`}
        className="w-76 [--cui-popup-radius:var(--radius-2xl)]"
        collisionPadding={12}
        padding="none"
        side={side}
      >
        {card}
      </PopoverContent>
    </Popover>
  );
}
