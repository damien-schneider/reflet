import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ComponentProps, ReactNode } from "react";

interface DetailRowProps {
  children: ReactNode;
  label: string;
}

/** A name in a narrow column and its value beside it. */
export function DetailRow({ children, label }: DetailRowProps) {
  return (
    <div className="flex min-h-6 items-baseline">
      <Text as="dt" className="w-22 shrink-0" size="label" tone="muted">
        {label}
      </Text>
      <Text as="dd" className="min-w-0 flex-1 break-words" size="label">
        {children}
      </Text>
    </div>
  );
}

interface ValueButtonProps
  extends Omit<ComponentProps<typeof Button>, "className" | "variant"> {
  isEmpty?: boolean;
  /** "Priority". The value is read after it. */
  name: string;
  valueText: string;
}

/** A value admins can change: text until somebody points at it. */
export function ValueButton({
  children,
  isEmpty = false,
  name,
  valueText,
  ...button
}: ValueButtonProps) {
  return (
    <Button
      aria-label={`${name}: ${valueText}`}
      {...button}
      className="-my-1 -ml-2 h-auto min-h-6 max-w-full shrink justify-start text-left whitespace-normal [--cui-button-padding-inline:0.5rem]"
      size="xs"
      variant="ghost"
    >
      <Text
        as="span"
        className="min-w-0 break-words"
        size="label"
        tone={isEmpty ? "muted" : "foreground"}
      >
        {children ?? valueText}
      </Text>
    </Button>
  );
}
