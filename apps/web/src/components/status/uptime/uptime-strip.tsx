"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { CSSProperties, KeyboardEvent, PointerEvent } from "react";
import { useRef, useState } from "react";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import { uptimeOf } from "@/components/status/uptime/uptime-days";
import {
  describeTroubleTime,
  describeUptimeDay,
  formatUptime,
  formatUtcDay,
} from "@/components/status/uptime/uptime-format";
import type { UptimeNow } from "@/components/status/uptime/uptime-marks";
import { UptimeMarks } from "@/components/status/uptime/uptime-marks";
import { percentAt } from "@/components/status/uptime/uptime-runs";
import type { UptimeScrub } from "@/components/status/uptime/use-uptime-scrub";

const WEEK = 7;

/** Where each key takes the picked day, among `count` of them. */
const moveByKey = (key: string, index: number, count: number) => {
  const targets: Record<string, number> = {
    ArrowDown: index - 1,
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    ArrowUp: index + 1,
    End: count - 1,
    Home: 0,
    PageDown: index - WEEK,
    PageUp: index + WEEK,
  };
  const target = targets[key];
  return target === undefined ? null : Math.min(Math.max(target, 0), count - 1);
};

const valueText = (day: UptimeDay): string => {
  const parts = [formatUtcDay(day.date), describeUptimeDay(day)];
  const uptime = uptimeOf([day]);
  if (uptime !== null) {
    parts.push(`${formatUptime(uptime)} uptime`);
  }
  return parts.join(", ");
};

export interface UptimeStripProps {
  days: readonly UptimeDay[];
  /** Names the strip for a screen reader, e.g. the monitor. */
  label: string;
  now: UptimeNow;
  /** Set when a marked day leads somewhere: its incident, or its checks. */
  onOpenDay?: (day: UptimeDay) => void;
  openHint?: string;
  pulseKey?: number;
  scrub: UptimeScrub;
}

const isMarked = (day: UptimeDay | undefined): day is UptimeDay =>
  day?.kind === "down" || day?.kind === "slow";

/** The first tap on a phone reads the day; the second one opens it. */
function useStripInput({ days, onOpenDay, scrub }: UptimeStripProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const pressedOnDate = useRef<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const pickedIndex = days.findIndex((day) => day.date === scrub.date);
  const index = pickedIndex === -1 ? days.length - 1 : pickedIndex;

  const pickAt = (clientX: number) => {
    const box = stripRef.current?.getBoundingClientRect();
    if (box && box.width > 0) {
      const ratio = Math.min(Math.max((clientX - box.left) / box.width, 0), 1);
      const day = days[Math.round(ratio * (days.length - 1))];
      setIsActive(true);
      scrub.onDateChange(day?.date ?? null);
    }
  };
  const leave = () => {
    setIsActive(false);
    scrub.onDateChange(null);
  };
  const openPicked = () => {
    const day = days[index];
    if (scrub.date !== null && isMarked(day)) {
      onOpenDay?.(day);
    }
  };

  return {
    handlers: {
      onBlur: leave,
      onClick: () => {
        if (pressedOnDate.current === scrub.date) {
          openPicked();
        }
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === "Enter") {
          openPicked();
          return;
        }
        if (event.key === "Escape" && scrub.date !== null) {
          event.stopPropagation();
          leave();
          return;
        }
        const next = moveByKey(event.key, index, days.length);
        if (next !== null) {
          event.preventDefault();
          setIsActive(true);
          scrub.onDateChange(days[next]?.date ?? null);
        }
      },
      onPointerDown: (event: PointerEvent) => {
        pressedOnDate.current = scrub.date;
        pickAt(event.clientX);
      },
      onPointerLeave: (event: PointerEvent) => {
        if (event.pointerType === "mouse") {
          leave();
        }
      },
      onPointerMove: (event: PointerEvent) => pickAt(event.clientX),
    },
    index,
    isActive,
    stripRef,
  };
}

type PositionStyle = CSSProperties & Record<`--${string}`, string>;

interface DayTooltipProps {
  day: UptimeDay;
  hint?: string;
  position: string;
}

function DayTooltip({ day, hint, position }: DayTooltipProps) {
  const style: PositionStyle = { "--at": position };
  const time = describeTroubleTime(day);
  return (
    <Tooltip open>
      <TooltipTrigger
        render={
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 start-(--at) w-0"
            style={style}
          />
        }
      />
      <TooltipContent className="pointer-events-none" side="top">
        <span className="flex flex-col">
          <Text as="span" size="caption" weight="semibold">
            {formatUtcDay(day.date)} · {describeUptimeDay(day)}
          </Text>
          <span className="flex flex-col opacity-70">
            {time ? (
              <Text as="span" size="caption">
                {time}
              </Text>
            ) : null}
            {hint ? (
              <Text as="span" size="caption">
                {hint}
              </Text>
            ) : null}
          </span>
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Ninety days as one control: a single tab stop read with the arrow keys, a
 * pointer or a finger. Whoever holds `scrub` shows the picked day elsewhere.
 */
export function UptimeStrip(props: UptimeStripProps) {
  const { days, label, now, onOpenDay, openHint, pulseKey, scrub } = props;
  const { handlers, index, isActive, stripRef } = useStripInput(props);
  const day = days[index];
  const isPicked = scrub.date !== null;
  const canOpen = Boolean(onOpenDay) && isPicked && isMarked(day);

  return (
    <div
      {...handlers}
      aria-label={`Uptime by day, ${label}`}
      aria-valuemax={days.length}
      aria-valuemin={1}
      aria-valuenow={index + 1}
      aria-valuetext={day ? valueText(day) : undefined}
      className={cn(
        "focus-visible:outline-ring relative h-6 touch-pan-y rounded-sm outline-offset-4 focus-visible:outline-2",
        canOpen && "cursor-pointer"
      )}
      ref={stripRef}
      role="slider"
      tabIndex={0}
    >
      <UptimeMarks days={days} now={now} pulseKey={pulseKey} />
      {isActive && isPicked && isMarked(day) ? (
        <DayTooltip
          day={day}
          hint={canOpen ? openHint : undefined}
          key={day.date}
          position={percentAt(index, days.length)}
        />
      ) : null}
    </div>
  );
}
