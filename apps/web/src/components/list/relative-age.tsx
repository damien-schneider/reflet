"use client";

import type { TypeSize, TypeTone } from "@ctrl-ui/react/ui/typography";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  formatRelativeAge,
  formatServerDate,
  formatShortServerDate,
} from "@/components/list/relative-age-format";
import { useMinute } from "@/hooks/use-minute";
import { fullMomentLabel } from "@/lib/moment-label";

interface RelativeAgeProps {
  at: number;
  /** Layout only. */
  className?: string;
  /** In a sentence it reads "2 hours ago" instead of "2h". */
  inSentence?: boolean;
  size?: TypeSize;
  tone?: TypeTone;
}

/**
 * "2h", "1d", "2w". Hover shows the full date and a screen reader hears "2 hours
 * ago". The server renders the date, because only the browser knows what time
 * it is for the reader.
 */
export function RelativeAge({
  at,
  className,
  inSentence = false,
  size = "label",
  tone = "muted",
}: RelativeAgeProps) {
  const minute = useMinute();
  const age =
    minute === null
      ? { long: formatServerDate(at), short: formatShortServerDate(at) }
      : formatRelativeAge(at, minute);

  return (
    <Text className={className} size={size} tone={tone}>
      <time
        dateTime={new Date(at).toISOString()}
        title={minute === null ? undefined : fullMomentLabel(at)}
      >
        {inSentence ? (
          age.long
        ) : (
          <>
            <span aria-hidden="true">{age.short}</span>
            <span className="sr-only">{age.long}</span>
          </>
        )}
      </time>
    </Text>
  );
}
