"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CheckCircle } from "@phosphor-icons/react";
import { useState } from "react";
import { DemoWindow } from "@/features/marketing/product/demo-window";
import {
  DAY_COUNT,
  dayLabel,
  explainDay,
  FIRST_DAY,
  MONITORS,
} from "@/features/marketing/product/demos/status/uptime-example";
import { UptimeStrip } from "@/features/marketing/product/demos/status/uptime-strip";

const LAST_INDEX = DAY_COUNT - 1;

const LEGEND = [
  { label: "Up", mark: "bg-mark-soft size-1" },
  { label: "Slow", mark: "bg-mark-slow h-3 w-1" },
  { label: "Down", mark: "bg-down h-3 w-1" },
] as const;

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {LEGEND.map(({ label, mark }) => (
        <span className="flex items-center gap-1.5" key={label}>
          <span aria-hidden="true" className={cn("rounded-full", mark)} />
          <Text size="caption" tone="muted">
            {label}
          </Text>
        </span>
      ))}
      <Text size="caption" tone="muted">
        Taller lasted longer
      </Text>
    </div>
  );
}

/** Ninety days of four services. Every day says what happened on it. */
export function StatusDemo() {
  const [day, setDay] = useState(FIRST_DAY);
  const { detail, title } = explainDay(day);
  const label = dayLabel(day);
  return (
    <DemoWindow
      className="flex flex-col justify-center gap-7"
      label="Example: a public status page"
    >
      <span className="flex items-center gap-2.5">
        <CheckCircle aria-hidden className="text-olive shrink-0" size={24} />
        <Heading level={3} size="heading-3" weight="medium">
          All systems operational
        </Heading>
      </span>
      <div className="flex flex-col gap-3">
        <div className="has-focus-visible:outline-ring relative rounded-md outline-offset-8 has-focus-visible:outline-2">
          <div aria-hidden="true" className="relative">
            <span className="absolute inset-y-0 right-0.5 left-0.5">
              <span
                className="bg-hover absolute -inset-y-2 w-3 -translate-x-1/2 rounded-sm"
                style={{ left: `${(day / LAST_INDEX) * 100}%` }}
              />
            </span>
            <div className="relative flex flex-col gap-3">
              {MONITORS.map((monitor) => (
                <UptimeStrip day={day} key={monitor.name} monitor={monitor} />
              ))}
            </div>
          </div>
          <input
            aria-label="Day"
            aria-valuetext={`${label}. ${title}. ${detail}`}
            className="absolute inset-0 m-0 size-full cursor-pointer touch-pan-y appearance-none opacity-0 [&::-webkit-slider-thumb]:h-full [&::-webkit-slider-thumb]:w-1 [&::-webkit-slider-thumb]:appearance-none"
            max={LAST_INDEX}
            min={0}
            onChange={(event) => setDay(event.currentTarget.valueAsNumber)}
            onPointerMove={(event) => {
              const { left, width } =
                event.currentTarget.getBoundingClientRect();
              const share = (event.clientX - left) / width;
              const hovered = Math.round(share * LAST_INDEX);
              setDay(Math.min(LAST_INDEX, Math.max(0, hovered)));
            }}
            type="range"
            value={day}
          />
        </div>
        <span className="flex items-baseline justify-between gap-3 pt-1">
          <Text size="caption" tone="muted">
            {dayLabel(0)}
          </Text>
          <Text size="caption" tone="muted">
            {dayLabel(LAST_INDEX)}
          </Text>
        </span>
        <Legend />
      </div>
      <div className="bg-card shadow-raised flex min-h-28 flex-col gap-1.5 rounded-xl p-4 sm:min-h-26 sm:p-5">
        <Text size="caption" tone="muted" weight="medium">
          {label}
        </Text>
        <Text className="text-pretty" weight="medium">
          {title}
        </Text>
        <Text className="text-pretty" size="label" tone="muted">
          {detail}
        </Text>
      </div>
    </DemoWindow>
  );
}
