"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { arrayMove } from "@dnd-kit/sortable";
import { ArrowDown, ArrowUp } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { IncidentCard } from "@/features/status/components/incident-card";
import type { MonitorManagement } from "@/features/status/components/monitor-card";
import { MonitorCard } from "@/features/status/components/monitor-card";
import { SortableMonitorList } from "@/features/status/components/sortable-monitor-list";
import { StatusDot } from "@/features/status/components/status-dot";
import {
  OVERALL_STATUS_BANNER_CLASS,
  OVERALL_STATUS_MESSAGE,
} from "@/features/status/lib/status-meta";
import { convexErrorMessage } from "@/lib/convex-error-message";

type MonitorList = FunctionReturnType<typeof api.status.monitors.listMonitors>;
type Monitor = MonitorList["monitors"][number];

export function OverallStatusBanner({ monitors, overallStatus }: MonitorList) {
  const pausedCount = monitors.filter(
    (monitor) => monitor.status === "paused"
  ).length;
  const checkedCount = monitors.length - pausedCount;
  // Only paused monitors leave nothing to report on.
  const message =
    overallStatus === "no_monitors"
      ? "Every monitor is paused"
      : OVERALL_STATUS_MESSAGE[overallStatus];

  return (
    <output
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-(--radius-panel) p-4 text-sm font-medium",
        OVERALL_STATUS_BANNER_CLASS[overallStatus]
      )}
    >
      <StatusDot pulse size="lg" status={overallStatus} />
      {message}
      <span className="ml-auto text-xs font-normal tabular-nums opacity-80">
        {checkedCount} {checkedCount === 1 ? "monitor" : "monitors"} checked
        {pausedCount > 0 && ` · ${pausedCount} paused`}
      </span>
    </output>
  );
}

export function ActiveIncidents({
  isAdmin,
  organizationId,
}: {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}) {
  const activeIncidents = useQuery(api.status.incidents.getActiveIncidents, {
    organizationId,
  });
  const postIncidentUpdate = useMutation(
    api.status.incidents.postIncidentUpdate
  );

  if (!activeIncidents || activeIncidents.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="active-incidents" className="space-y-3">
      <h2 className="text-heading-4 font-semibold" id="active-incidents">
        Active incidents
      </h2>
      {activeIncidents.map((incident) => (
        <IncidentCard
          incident={incident}
          key={incident._id}
          onPostUpdate={
            isAdmin
              ? async (incidentId, status, message) => {
                  await postIncidentUpdate({ incidentId, message, status });
                }
              : undefined
          }
        />
      ))}
    </section>
  );
}

interface MonitorGroup {
  /** `null` holds the monitors without a group, whatever groups are named. */
  groupName: string | null;
  monitors: Monitor[];
}

const UNGROUPED_LABEL = "Ungrouped";

/** Keeps the order `listMonitors` returns: ungrouped first, then each group. */
const groupMonitors = (monitors: Monitor[]): MonitorGroup[] => {
  const groups = new Map<string | null, Monitor[]>();
  for (const monitor of monitors) {
    const groupName = monitor.groupName ?? null;
    const groupMonitors = groups.get(groupName);
    if (groupMonitors) {
      groupMonitors.push(monitor);
    } else {
      groups.set(groupName, [monitor]);
    }
  }
  return [...groups].map(([groupName, groupMonitors]) => ({
    groupName,
    monitors: groupMonitors,
  }));
};

interface GroupOrderEntry {
  groupName: string | null;
  monitorIds: Id<"statusMonitors">[];
}

const toOrder = (groups: MonitorGroup[]): GroupOrderEntry[] =>
  groups.map(({ groupName, monitors }) => ({
    groupName,
    monitorIds: monitors.map((monitor) => monitor._id),
  }));

function useReorderMonitors(organizationId: Id<"organizations">) {
  const reorder = useMutation(
    api.status.reorder.reorderMonitors
  ).withOptimisticUpdate((store, { groups }) => {
    const current = store.getQuery(api.status.monitors.listMonitors, {
      organizationId,
    });
    if (!current) {
      return;
    }
    const byId = new Map(current.monitors.map((m) => [m._id, m]));
    const monitors = groups.flatMap(({ monitorIds }) =>
      monitorIds.flatMap((id) => byId.get(id) ?? [])
    );
    store.setQuery(
      api.status.monitors.listMonitors,
      { organizationId },
      { ...current, monitors }
    );
  });
  return async (groups: GroupOrderEntry[]) => {
    try {
      await reorder({ groups, organizationId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t save the new order. Try again.")
      );
    }
  };
}

/** Edit, pause and delete actions, offered to admins only. */
function useMonitorManagement(
  isAdmin: boolean,
  organizationId: Id<"organizations">,
  groupNames: string[]
): MonitorManagement | undefined {
  const billingStatus = useQuery(api.billing.queries.getStatus, {
    organizationId,
  });
  const updateMonitor = useMutation(api.status.monitors.updateMonitor);
  const setMonitorPaused = useMutation(api.status.monitors.setMonitorPaused);
  const deleteMonitor = useMutation(api.status.monitors.deleteMonitor);
  if (!isAdmin) {
    return undefined;
  }
  return {
    groupNames,
    isPro: billingStatus?.tier === "pro",
    onDelete: (monitorId) => deleteMonitor({ monitorId }),
    onPausedChange: (monitorId, paused) =>
      setMonitorPaused({ monitorId, paused }),
    onUpdate: (monitorId, changes) => updateMonitor({ ...changes, monitorId }),
  };
}

const groupReorder = (
  groups: MonitorGroup[],
  index: number,
  saveOrder: (order: GroupOrderEntry[]) => Promise<void>
): GroupReorder => {
  // The ungrouped section always comes first, so only named groups move.
  const firstNamedIndex = groups.findIndex((group) => group.groupName !== null);
  return {
    canMoveDown: index < groups.length - 1,
    canMoveUp: index > firstNamedIndex,
    onMoveGroup: (offset) =>
      saveOrder(toOrder(arrayMove(groups, index, index + offset))),
    onReorderMonitors: (monitorIds) =>
      saveOrder(
        toOrder(groups).map((entry, entryIndex) =>
          entryIndex === index ? { ...entry, monitorIds } : entry
        )
      ),
  };
};

export function MonitorGroups({
  isAdmin,
  monitors,
  organizationId,
}: {
  isAdmin: boolean;
  monitors: Monitor[];
  organizationId: Id<"organizations">;
}) {
  const uptimeBars = useQuery(api.status.monitors.getMonitorsUptimeBars, {
    organizationId,
  });
  const saveOrder = useReorderMonitors(organizationId);
  const groups = groupMonitors(monitors);
  const groupNames = groups.flatMap(({ groupName }) => groupName ?? []);
  const manage = useMonitorManagement(isAdmin, organizationId, groupNames);
  const renderMonitor = (monitor: Monitor) => (
    <MonitorCard
      manage={manage}
      monitor={monitor}
      uptimeData={uptimeBars?.[monitor._id]}
    />
  );

  return (
    <>
      {groups.map((group, index) => (
        <MonitorGroupSection
          group={group}
          key={group.groupName ?? "ungrouped"}
          renderMonitor={renderMonitor}
          reorder={isAdmin ? groupReorder(groups, index, saveOrder) : undefined}
          showHeading={groupNames.length > 0}
        />
      ))}
    </>
  );
}

interface GroupReorder {
  canMoveDown: boolean;
  canMoveUp: boolean;
  onMoveGroup: (offset: -1 | 1) => void;
  onReorderMonitors: (monitorIds: Id<"statusMonitors">[]) => void;
}

function MonitorGroupSection({
  group,
  renderMonitor,
  reorder,
  showHeading,
}: {
  group: MonitorGroup;
  renderMonitor: (monitor: Monitor) => ReactNode;
  /** Present for admins only. */
  reorder?: GroupReorder;
  showHeading: boolean;
}) {
  const label = group.groupName ?? UNGROUPED_LABEL;
  return (
    <section
      aria-label={showHeading ? label : "Monitors"}
      className="space-y-4"
    >
      {showHeading && (
        <div className="flex items-center gap-2">
          <h2 className="text-heading-4 min-w-0 flex-1 font-semibold break-words">
            {label}
          </h2>
          {reorder && group.groupName !== null && (
            <GroupMoveButtons
              canMoveDown={reorder.canMoveDown}
              canMoveUp={reorder.canMoveUp}
              label={label}
              onMove={reorder.onMoveGroup}
            />
          )}
        </div>
      )}
      {reorder ? (
        <SortableMonitorList
          monitors={group.monitors}
          onReorder={reorder.onReorderMonitors}
          renderMonitor={renderMonitor}
        />
      ) : (
        group.monitors.map((monitor) => (
          <div key={monitor._id}>{renderMonitor(monitor)}</div>
        ))
      )}
    </section>
  );
}

function GroupMoveButtons({
  canMoveDown,
  canMoveUp,
  label,
  onMove,
}: {
  canMoveDown: boolean;
  canMoveUp: boolean;
  label: string;
  onMove: (offset: -1 | 1) => void;
}) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        aria-label={`Move ${label} up`}
        disabled={!canMoveUp}
        iconOnly
        onClick={() => onMove(-1)}
        size="sm"
        variant="ghost"
      >
        <ArrowUp />
      </Button>
      <Button
        aria-label={`Move ${label} down`}
        disabled={!canMoveDown}
        iconOnly
        onClick={() => onMove(1)}
        size="sm"
        variant="ghost"
      >
        <ArrowDown />
      </Button>
    </div>
  );
}
