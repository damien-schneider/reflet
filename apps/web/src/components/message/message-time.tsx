"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { format as formatDate } from "date-fns";
import { formatShortAge } from "@/components/message/short-age";

interface MessageTimeProps {
  /** `age` reads "2h", `clock` reads "9:20 am" for lists split by day. */
  format?: "age" | "clock";
  sentAt: number;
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
        {format === "clock"
          ? formatDate(sentAt, "h:mm aaa")
          : formatShortAge(sentAt, Date.now())}
      </TooltipTrigger>
      <TooltipContent>{exact}</TooltipContent>
    </Tooltip>
  );
}
