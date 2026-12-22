"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { format as formatDate } from "date-fns";
import {
  formatRelativeAge,
  formatShortServerDate,
} from "@/components/list/relative-age-format";
import { useMinute } from "@/hooks/use-minute";

interface MessageTimeProps {
  /** `age` reads "2h", `clock` reads "9:20 am" for lists split by day. */
  format?: "age" | "clock";
  sentAt: number;
}

/** The server renders the day: only the browser knows the reader’s time. */
function MessageAge({ sentAt }: Pick<MessageTimeProps, "sentAt">) {
  const minute = useMinute();
  return minute === null
    ? formatShortServerDate(sentAt)
    : formatRelativeAge(sentAt, minute).short;
}

export function MessageTime({ format = "age", sentAt }: MessageTimeProps) {
  const exact = formatDate(sentAt, "MMMM d, yyyy 'at' h:mm aaa");
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <time
            dateTime={new Date(sentAt).toISOString()}
            suppressHydrationWarning
          />
        }
      >
        {format === "clock" ? (
          formatDate(sentAt, "h:mm aaa")
        ) : (
          <MessageAge sentAt={sentAt} />
        )}
      </TooltipTrigger>
      <TooltipContent>{exact}</TooltipContent>
    </Tooltip>
  );
}
