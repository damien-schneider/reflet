import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Monitor } from "@/features/marketing/product/demos/status/uptime-example";
import {
  DAY_COUNT,
  troubleOn,
} from "@/features/marketing/product/demos/status/uptime-example";

const DAYS = Array.from({ length: DAY_COUNT }, (_, day) => day);

/** A bar grows with the minutes it stands for, between these two heights. */
const SHORTEST_BAR = 10;
const TALLEST_BAR = 28;
const PIXELS_PER_MINUTE = 1.2;

const barHeight = (minutes: number) =>
  Math.min(TALLEST_BAR, SHORTEST_BAR + minutes * PIXELS_PER_MINUTE);

/** One service: a dot for each day, and a bar where something went wrong. */
export function UptimeStrip({
  day,
  monitor,
}: {
  day: number;
  monitor: Monitor;
}) {
  const current = troubleOn(monitor, day);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-3">
        <Text size="label" weight="medium">
          {monitor.name}
        </Text>
        <Text size="caption" tone={current ? "foreground" : "muted"}>
          {current
            ? `${current.kind === "down" ? "Down" : "Slow"} for ${current.minutes} min`
            : "Up"}
        </Text>
      </span>
      <span className="flex h-7 items-center justify-between">
        {DAYS.map((index) => {
          const trouble = troubleOn(monitor, index);
          return trouble ? (
            <span
              className={cn(
                "w-0.5 shrink-0 rounded-full sm:w-1",
                trouble.kind === "down" ? "bg-down" : "bg-mark-slow"
              )}
              key={index}
              style={{ height: barHeight(trouble.minutes) }}
            />
          ) : (
            <span
              className="bg-mark-soft size-0.5 shrink-0 rounded-full sm:size-1"
              key={index}
            />
          );
        })}
      </span>
    </div>
  );
}
