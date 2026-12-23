"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import type {
  UptimeBucket,
  UptimeDay,
} from "@/components/status/uptime/uptime-days";
import {
  fillUptimeDays,
  toUtcDay,
  uptimeOf,
} from "@/components/status/uptime/uptime-days";
import {
  describeUptimeDay,
  formatUptime,
  formatUtcDay,
} from "@/components/status/uptime/uptime-format";
import type { UptimeNow } from "@/components/status/uptime/uptime-marks";
import { UptimeStrip } from "@/components/status/uptime/uptime-strip";
import type { UptimeScrub } from "@/components/status/uptime/use-uptime-scrub";

const readDay = (day: UptimeDay) => {
  const uptime = uptimeOf([day]);
  return {
    meta: describeUptimeDay(day),
    uptime: uptime === null ? null : formatUptime(uptime),
  };
};

interface UptimeFigureProps {
  isTrouble?: boolean;
  meta?: string;
  picked: UptimeDay | undefined;
  /** Empty while the days load: the room stays, and nothing is claimed. */
  uptime: string;
}

function UptimeFigures({ isTrouble, meta, picked, uptime }: UptimeFigureProps) {
  const figures = picked ? readDay(picked) : { meta, uptime };
  return (
    <span className="ms-auto flex shrink-0 items-baseline gap-4">
      {figures.meta ? (
        <Text
          as="span"
          className={cn("text-end", !(picked || isTrouble) && "max-md:hidden")}
          numeric
          size="label"
          tone="muted"
        >
          {figures.meta}
        </Text>
      ) : null}
      {figures.uptime === null ? null : (
        <Text
          as="span"
          className="min-w-14 text-end"
          numeric
          size="body"
          weight="medium"
        >
          {figures.uptime}
        </Text>
      )}
    </span>
  );
}

interface UptimeNameProps {
  isMuted: boolean;
  isOpen?: boolean;
  name: string;
  onOpen?: () => void;
}

function UptimeName({ isMuted, isOpen, name, onOpen }: UptimeNameProps) {
  const text = (
    <Text
      as="span"
      className="block truncate"
      size="body"
      tone={isMuted ? "muted" : "default"}
      weight="medium"
    >
      {name}
    </Text>
  );
  if (!onOpen) {
    return <span className="max-w-full min-w-0 shrink">{text}</span>;
  }
  return (
    <button
      aria-expanded={isOpen}
      className="max-w-full min-w-0 shrink cursor-pointer rounded-sm underline-offset-3 hover:underline"
      onClick={onOpen}
      title={name}
      type="button"
    >
      {text}
    </button>
  );
}

export interface UptimeRowProps {
  /** Shown on hover or focus beside the figures, e.g. a row menu. */
  actions?: ReactNode;
  address?: string;
  /** `undefined` while they load. */
  buckets: readonly UptimeBucket[] | undefined;
  /** "Since Nov 26" is written while the monitor is younger than the window. */
  createdAt: number;
  /** Set when the name unfolds something under the row, instead of leading away. */
  isOpen?: boolean;
  isPaused?: boolean;
  /** `meta` says something is wrong, so a phone finds room for it too. */
  isTrouble?: boolean;
  /** Sits in the left margin, e.g. a drag handle. */
  leading?: ReactNode;
  /** A short fact at the right, such as the last response time. */
  meta?: string;
  name: string;
  now: UptimeNow;
  /** Makes the name a button. */
  onOpen?: () => void;
  onOpenDay?: (day: UptimeDay) => void;
  openHint?: string;
  pulseKey?: number;
  scrub: UptimeScrub;
}

const metaOf = ({ createdAt, isPaused, meta, scrub }: UptimeRowProps) => {
  const firstDay = scrub.dates[0];
  const isYoung = firstDay !== undefined && toUtcDay(createdAt) > firstDay;
  return [
    isPaused ? "Paused" : null,
    isYoung ? `Since ${formatUtcDay(createdAt)}` : null,
    isPaused ? null : meta,
  ]
    .filter(Boolean)
    .join(" · ");
};

/** One service: its name, how it answers, and every day of the window. */
export function UptimeRow(props: UptimeRowProps) {
  const { actions, address, buckets, leading, name, now, scrub } = props;
  const isPaused = props.isPaused ?? false;
  const days = fillUptimeDays(buckets ?? [], scrub.dates);
  const picked = days.find((day) => day.date === scrub.date);
  return (
    <div className="group/uptime relative flex flex-col gap-2">
      {leading}
      <div className="flex min-h-5 min-w-0 items-baseline gap-4">
        <span className="flex min-w-0 items-baseline gap-2">
          <UptimeName
            isMuted={isPaused}
            isOpen={props.isOpen}
            name={name}
            onOpen={props.onOpen}
          />
          {address ? (
            <Text
              as="span"
              className="min-w-0 flex-1 truncate max-sm:hidden"
              size="label"
              tone="muted"
            >
              {address}
            </Text>
          ) : null}
          {actions}
        </span>
        <UptimeFigures
          isTrouble={props.isTrouble}
          meta={metaOf(props)}
          picked={picked}
          uptime={buckets ? formatUptime(uptimeOf(days)) : ""}
        />
      </div>
      <UptimeStrip
        days={days}
        label={name}
        now={isPaused ? "none" : now}
        onOpenDay={props.onOpenDay}
        openHint={props.openHint}
        pulseKey={props.pulseKey}
        scrub={scrub}
      />
    </div>
  );
}
