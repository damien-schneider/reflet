"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { EyeSlash } from "@phosphor-icons/react";
import { isFailingNow } from "@reflet/backend/convex/status/lib/monitors/monitor_health";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import { formatLatency } from "@/components/status/uptime/uptime-format";
import { UptimeRow } from "@/components/status/uptime/uptime-row";
import type { UptimeScrub } from "@/components/status/uptime/use-uptime-scrub";
import type { MonitorMenuProps } from "@/features/status/components/monitors/monitor-menu";
import { MonitorMenu } from "@/features/status/components/monitors/monitor-menu";
import type {
  Monitor,
  UptimeByMonitor,
} from "@/features/status/lib/health/health-types";
import { monitorNow } from "@/features/status/lib/health/health-words";
import { shortAddress } from "@/features/status/lib/health/monitor-draft";

export interface MonitorRowProps {
  /** Admins only. */
  menu?: Omit<MonitorMenuProps, "monitor" | "onEdit">;
  monitor: Monitor;
  onOpen: () => void;
  onOpenDay: (monitor: Monitor, day: UptimeDay) => void;
  scrub: UptimeScrub;
  /** `undefined` while the days load. */
  uptime?: UptimeByMonitor[string]["days"];
}

const metaOf = (monitor: Monitor): string | undefined => {
  if (monitor.lastCheckedAt === undefined) {
    return;
  }
  if (isFailingNow(monitor)) {
    return monitor.status === "major_outage" ? "Down" : "Having trouble";
  }
  return monitor.lastResponseTimeMs === undefined
    ? undefined
    : formatLatency(monitor.lastResponseTimeMs);
};

export function MonitorRow({
  menu,
  monitor,
  onOpen,
  onOpenDay,
  scrub,
  uptime,
}: MonitorRowProps) {
  return (
    <UptimeRow
      actions={
        <>
          {monitor.isPublic ? null : (
            <Text
              as="span"
              className="inline-flex shrink-0 items-center gap-1 self-center"
              size="caption"
              tone="muted"
            >
              <EyeSlash aria-hidden="true" />
              Team only
            </Text>
          )}
          {menu ? (
            <span className="-my-1 inline-flex shrink-0 self-center opacity-0 transition-opacity duration-150 group-focus-within/uptime:opacity-100 group-hover/uptime:opacity-100 has-[[aria-expanded=true]]:opacity-100 pointer-coarse:opacity-100">
              <MonitorMenu {...menu} monitor={monitor} onEdit={onOpen} />
            </span>
          ) : null}
        </>
      }
      address={shortAddress(monitor.url)}
      buckets={uptime}
      createdAt={monitor.createdAt}
      isPaused={monitor.status === "paused"}
      isTrouble={isFailingNow(monitor)}
      meta={metaOf(monitor)}
      name={monitor.name}
      now={monitorNow(monitor)}
      onOpen={onOpen}
      onOpenDay={(day) => onOpenDay(monitor, day)}
      openHint="Click to see what happened"
      pulseKey={monitor.lastCheckedAt}
      scrub={scrub}
    />
  );
}
