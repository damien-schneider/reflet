"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { CSSProperties, PointerEvent } from "react";
import { useState } from "react";
import type { SparkDay } from "@/features/surveys/lib/results/overview-words";
import { countOf } from "@/lib/count-words";

/** Six pixels a response while days are quiet, then the busiest day fills the box. */
const PX_PER_RESPONSE = 6;
const BOX_PX = 34;

type BarStyle = CSSProperties & Record<`--${string}`, string>;

const dayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const dayWords = (date: string): string => dayFormat.format(new Date(date));

const responseWords = (count: number): string => countOf(count, "response");

const heightOf = (count: number, busiest: number): string =>
  busiest * PX_PER_RESPONSE <= BOX_PX
    ? `${count * PX_PER_RESPONSE}px`
    : `${(count / busiest) * BOX_PX}px`;

function SparkAxis({
  days,
  picked,
}: {
  days: readonly SparkDay[];
  picked: SparkDay | undefined;
}) {
  if (picked) {
    return (
      <Text as="span" className="mx-auto" numeric size="micro" tone="muted">
        {dayWords(picked.date)}, {responseWords(picked.count)}
      </Text>
    );
  }
  return [days[0], days.at(-1)].map((day, index) =>
    day ? (
      <Text
        as="span"
        className={index === 0 ? undefined : "ms-auto"}
        key={index === 0 ? "first" : "last"}
        numeric
        size="micro"
        tone="muted"
      >
        {dayWords(day.date)}
      </Text>
    ) : null
  );
}

const summaryOf = (days: readonly SparkDay[], busiest: number): string => {
  const span = `in the last ${days.length} days`;
  const busiestDay = days.find((day) => day.count === busiest);
  return busiestDay && busiest > 0
    ? `Responses per day ${span}. The busiest was ${dayWords(busiestDay.date)} with ${busiest}.`
    : `No responses ${span}.`;
};

/** Responses per day. Point at a day, or tap it, and the line below names it. */
export function ResponseSpark({ days }: { days: readonly SparkDay[] }) {
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const busiest = Math.max(0, ...days.map((day) => day.count));
  const picked = pickedIndex === null ? undefined : days[pickedIndex];

  const pick = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * days.length);
    setPickedIndex(index in days ? index : null);
  };
  /** A finger has left the moment it tapped, and still wants to read. */
  const leave = ({ pointerType }: PointerEvent<HTMLElement>) => {
    if (pointerType === "mouse") {
      setPickedIndex(null);
    }
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      <ol
        aria-label={summaryOf(days, busiest)}
        className="flex h-8.5 items-end gap-0.5"
        onPointerDown={pick}
        onPointerLeave={leave}
        onPointerMove={pick}
      >
        {days.map((day) => {
          const style: BarStyle = { "--bar": heightOf(day.count, busiest) };
          return (
            <li
              className={cn(
                "h-(--bar) min-h-0.5 flex-1 rounded-xs transition-opacity duration-(--duration-fast) motion-reduce:transition-none",
                day.count === 0 && "bg-pill",
                day.count > 0 && (day.isRecent ? "bg-olive" : "bg-mark-soft"),
                picked && picked !== day && "opacity-50"
              )}
              key={day.date}
              style={style}
            >
              <span className="sr-only">
                {dayWords(day.date)}: {responseWords(day.count)}
              </span>
            </li>
          );
        })}
      </ol>
      <div aria-hidden="true" className="flex h-4 items-center">
        <SparkAxis days={days} picked={picked} />
      </div>
    </div>
  );
}
