import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { MessageActions } from "@/components/message/message-actions";
import type { MessageDensity } from "@/components/message/message-head";

/** The mark stands under the pictures of the messages around it. */
const MARK_CLASS = { comfortable: "w-9", compact: "w-7" } as const;

interface MessageEventProps {
  /** Icon buttons for the corner, as on a message. */
  actions?: ReactNode;
  /** One sentence: "Maya moved this to Planned". */
  children: ReactNode;
  className?: string;
  density?: MessageDensity;
  icon?: ReactNode;
  time?: ReactNode;
}

/** Something that happened between two messages. */
export function MessageEvent({
  actions,
  children,
  className,
  density = "compact",
  icon,
  time,
}: MessageEventProps) {
  return (
    <div
      className={cn("group/message relative flex items-start gap-3", className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "text-muted-foreground mt-0.5 flex shrink-0 justify-center [&>svg]:size-3.75",
          MARK_CLASS[density]
        )}
      >
        {icon}
      </span>
      <Text as="p" className="min-w-0" size="label" tone="muted">
        {children}
        {time ? <>, {time}</> : null}
      </Text>
      {actions ? <MessageActions>{actions}</MessageActions> : null}
    </div>
  );
}
