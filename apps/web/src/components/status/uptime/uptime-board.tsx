"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { CSSProperties, ReactNode } from "react";
import { formatUtcDay } from "@/components/status/uptime/uptime-format";
import type { UptimeScrub } from "@/components/status/uptime/use-uptime-scrub";

type RatioStyle = CSSProperties & Record<`--${string}`, number>;

const DOT = "bg-mark-soft size-1 rounded-full";
const BAR = "h-3 w-1 rounded-full";

const LEGEND = [
  { key: <span className={DOT} />, label: "Operational" },
  { key: <span className={cn(BAR, "bg-mark-slow")} />, label: "Slow" },
  { key: <span className={cn(BAR, "bg-down")} />, label: "Down" },
  {
    key: (
      <span className="*:bg-faint flex items-center gap-0.5 *:w-1 *:rounded-full">
        <span className="h-1" />
        <span className="h-2" />
        <span className="h-3" />
      </span>
    ),
    label: "Taller lasted longer",
  },
];

function UptimeAxis({ date, dates }: { date: string | null; dates: string[] }) {
  const first = dates[0];
  return (
    <div
      aria-hidden="true"
      className="text-muted-foreground relative flex items-center justify-between gap-4"
    >
      <Text as="span" size="caption">
        {first ? formatUtcDay(first) : null}
      </Text>
      <span
        className={cn(
          "hidden items-center gap-4.5 transition-opacity duration-150 md:flex",
          date !== null && "opacity-0"
        )}
      >
        {LEGEND.map(({ key, label }) => (
          <span className="flex items-center gap-1.5" key={label}>
            {key}
            <Text as="span" size="caption">
              {label}
            </Text>
          </span>
        ))}
      </span>
      <Text as="span" size="caption">
        Today
      </Text>
      {date === null ? null : (
        <span className="bg-foreground text-background absolute start-[clamp(1.5rem,calc(0.125rem+var(--at)*(100%-0.4375rem)),calc(100%-1.5rem))] -translate-x-1/2 rounded-full px-2 py-0.75 whitespace-nowrap rtl:translate-x-1/2">
          <Text as="span" numeric size="caption" weight="semibold">
            {formatUtcDay(date)}
          </Text>
        </span>
      )}
    </div>
  );
}

interface UptimeBoardProps {
  /** `UptimeRow`s, with a group head above each set when there are several. */
  children: ReactNode;
  className?: string;
  scrub: UptimeScrub;
}

/** One axis for every row; picking a day runs one band through all of them. */
export function UptimeBoard({ children, className, scrub }: UptimeBoardProps) {
  const { date, dates } = scrub;
  const index = date === null ? -1 : dates.indexOf(date);
  const style: RatioStyle = {
    "--at": dates.length > 1 ? index / (dates.length - 1) : 1,
  };
  return (
    <div className={cn("flex flex-col gap-4.5", className)} style={style}>
      <div className="relative isolate flex flex-col gap-5.5">
        {index === -1 ? null : (
          <span
            aria-hidden="true"
            className="bg-well absolute -inset-y-1 start-[calc(0.125rem+var(--at)*(100%-0.4375rem)-0.4375rem)] -z-10 w-3.5 rounded-full"
          />
        )}
        {children}
      </div>
      <UptimeAxis date={date} dates={dates} />
    </div>
  );
}
