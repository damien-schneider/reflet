"use client";

import type { TypeSize, TypeTone } from "@ctrl-ui/react/ui/typography";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useSyncExternalStore } from "react";
import {
  formatFullDate,
  formatRelativeAge,
  formatServerDate,
} from "@/components/list/relative-age-format";

const MINUTE_MS = 60_000;

const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | undefined;

/** One clock for every age on the page. */
function subscribeToMinutes(onTick: () => void) {
  listeners.add(onTick);
  ticker ??= setInterval(() => {
    for (const listener of listeners) {
      listener();
    }
  }, MINUTE_MS);

  return () => {
    listeners.delete(onTick);
    if (listeners.size === 0) {
      clearInterval(ticker);
      ticker = undefined;
    }
  };
}

const getMinute = () => Math.floor(Date.now() / MINUTE_MS);
const getServerMinute = () => null;

interface RelativeAgeProps {
  at: number;
  /** Layout only. */
  className?: string;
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
  size = "label",
  tone = "muted",
}: RelativeAgeProps) {
  const minute = useSyncExternalStore(
    subscribeToMinutes,
    getMinute,
    getServerMinute
  );

  if (minute === null) {
    return (
      <Text className={className} size={size} tone={tone}>
        <time dateTime={new Date(at).toISOString()}>
          {formatServerDate(at)}
        </time>
      </Text>
    );
  }

  const age = formatRelativeAge(at, minute * MINUTE_MS);

  return (
    <Text className={className} size={size} tone={tone}>
      <time dateTime={new Date(at).toISOString()} title={formatFullDate(at)}>
        <span aria-hidden="true">{age.short}</span>
        <span className="sr-only">{age.long}</span>
      </time>
    </Text>
  );
}
