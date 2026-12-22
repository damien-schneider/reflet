import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";

interface MessageEventProps {
  /** One sentence: "Maya moved this to Planned". */
  children: ReactNode;
  className?: string;
  icon?: ReactNode;
  time?: ReactNode;
}

/** Something that happened between two messages. */
export function MessageEvent({
  children,
  className,
  icon,
  time,
}: MessageEventProps) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <span
        aria-hidden="true"
        className="text-muted-foreground mt-0.5 flex w-7 shrink-0 justify-center [&>svg]:size-3.75"
      >
        {icon}
      </span>
      <Text as="p" className="min-w-0" size="label" tone="muted">
        {children}
        {time ? <>, {time}</> : null}
      </Text>
    </div>
  );
}
