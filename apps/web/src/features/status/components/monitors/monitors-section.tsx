"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useState } from "react";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { SectionHead } from "@/components/page/section/section-head";
import type { UptimeDay } from "@/components/status/uptime/uptime-days";
import { useUptimeScrub } from "@/components/status/uptime/use-uptime-scrub";
import { AddMonitorDialog } from "@/features/status/components/add-monitor/add-monitor-dialog";
import { MonitorBoard } from "@/features/status/components/monitors/monitor-board";
import { MonitorsToolbar } from "@/features/status/components/monitors/monitors-toolbar";
import { MonitorSheet } from "@/features/status/components/sheet/monitor-sheet";
import { useHealthParams } from "@/features/status/hooks/use-health-params";
import { useMonitorActions } from "@/features/status/hooks/use-monitor-actions";
import type {
  HealthScope,
  Monitor,
} from "@/features/status/lib/health/health-types";

const PHONE_DAYS = 30;
const DESK_DAYS = 90;

interface MonitorsSectionProps {
  monitors: Monitor[];
  onOpenDay: (monitor: Monitor, day: UptimeDay) => void;
  scope: HealthScope;
}

export function MonitorsSection({
  monitors,
  onOpenDay,
  scope,
}: MonitorsSectionProps) {
  const { days, monitorId, setDays, showMonitor } = useHealthParams();
  const [isAdding, setIsAdding] = useState(false);
  const actions = useMonitorActions(scope.organizationId);
  const isRoomy = useMinWidth("sm");
  const shownDays = isRoomy || days < PHONE_DAYS ? days : PHONE_DAYS;
  const scrub = useUptimeScrub(shownDays);
  const uptime = useQuery(api.status.monitors.getMonitorsUptimeBars, {
    organizationId: scope.organizationId,
  });
  const plan = useQuery(api.billing.queries.getStatus, {
    organizationId: scope.organizationId,
  });
  const settings = {
    groupNames: [
      ...new Set(monitors.flatMap((monitor) => monitor.groupName ?? [])),
    ],
    isPro: plan?.tier === "pro",
    plansHref: `/dashboard/${scope.orgSlug}/project/billing`,
  };

  return (
    <section aria-labelledby="monitors" className="flex flex-col gap-4">
      <SectionHead
        actions={
          <MonitorsToolbar
            days={shownDays}
            longest={isRoomy ? DESK_DAYS : PHONE_DAYS}
            onAdd={scope.isAdmin ? () => setIsAdding(true) : undefined}
            onDaysChange={setDays}
          />
        }
        id="monitors"
        title="Monitors"
      />
      <MonitorBoard
        actions={scope.isAdmin ? actions : undefined}
        monitors={monitors}
        onOpen={(monitor) => showMonitor(monitor._id)}
        onOpenDay={onOpenDay}
        scrub={scrub}
        uptime={uptime}
      />
      <AddMonitorDialog
        {...settings}
        onOpenChange={setIsAdding}
        open={isAdding}
        organizationId={scope.organizationId}
      />
      <MonitorSheet
        {...settings}
        actions={scope.isAdmin ? actions : undefined}
        monitor={monitors.find((monitor) => monitor._id === monitorId) ?? null}
        onClose={() => showMonitor(null)}
      />
    </section>
  );
}
