import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";

const SIZE_CLASS = {
  /** One number that carries the step: "81%". */
  large: "[--text-display:2.75rem] [--text-display--line-height:1.05]",
  /** Two numbers in one: "7 of 10". */
  medium: "[--text-display:2.125rem] [--text-display--line-height:1.1]",
  /** One of several side by side. */
  small: "[--text-display:1.625rem] [--text-display--line-height:1.1]",
} as const;

interface StepFigureProps {
  children: ReactNode;
  size?: keyof typeof SIZE_CLASS;
}

/** A number worth reading from across the room. */
export function StepFigure({ children, size = "large" }: StepFigureProps) {
  return (
    <span className={cn("text-title block", SIZE_CLASS[size])}>
      <Text as="span" numeric size="display" weight="medium">
        {children}
      </Text>
    </span>
  );
}
