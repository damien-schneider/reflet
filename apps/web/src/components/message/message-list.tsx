import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { format, isThisYear, isToday, isYesterday } from "date-fns";
import type { ReactNode } from "react";
import { Fragment } from "react";

const dayLabel = (sentAt: number): string => {
  if (isToday(sentAt)) {
    return "Today";
  }
  if (isYesterday(sentAt)) {
    return "Yesterday";
  }
  return format(sentAt, isThisYear(sentAt) ? "EEEE, MMMM d" : "MMMM d, yyyy");
};

interface Day<Item> {
  items: Item[];
  label: string;
}

const splitByDay = <Item extends MessageListItem>(
  items: readonly Item[]
): Day<Item>[] => {
  const days: Day<Item>[] = [];
  for (const item of items) {
    const label = dayLabel(item.sentAt);
    const last = days.at(-1);
    if (last?.label === label) {
      last.items.push(item);
    } else {
      days.push({ items: [item], label });
    }
  }
  return days;
};

interface MessageListItem {
  id: string;
  sentAt: number;
}

interface MessageListProps<Item extends MessageListItem> {
  children: (item: Item) => ReactNode;
  className?: string;
  /** Oldest first. */
  items: readonly Item[];
  /** "Conversation with Sofia Klein". */
  label: string;
  /** Puts a day between messages. Turn it off for short threads. */
  showDays?: boolean;
}

/** New messages are read out politely as they arrive. */
export function MessageList<Item extends MessageListItem>({
  children,
  className,
  items,
  label,
  showDays = true,
}: MessageListProps<Item>) {
  const days = showDays
    ? splitByDay(items)
    : [{ items: [...items], label: "" }];
  return (
    <div
      aria-label={label}
      className={cn("flex flex-col gap-6", className)}
      role="log"
    >
      {days.map((day) => (
        <Fragment key={`${day.label}:${day.items[0]?.id}`}>
          {day.label ? (
            <Text
              className="self-center"
              size="caption"
              suppressHydrationWarning
              tone="muted"
              weight="medium"
            >
              {day.label}
            </Text>
          ) : null}
          {day.items.map((item) => (
            <Fragment key={item.id}>{children(item)}</Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  );
}
