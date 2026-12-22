import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { isOrgMemberViewer } from "../../shared/access";
import type { monitorStatus } from "../tableFields";
import { isUnderMaintenance } from "./maintenanceWindows";

type MonitorDisplayStatus = Infer<typeof monitorStatus> | "maintenance";

export const overallStatusValidator = v.union(
  v.literal("operational"),
  v.literal("degraded"),
  v.literal("major_outage"),
  v.literal("maintenance"),
  v.literal("no_monitors")
);

export type OverallStatus = Infer<typeof overallStatusValidator>;

const OVERALL_STATUS_BY_PRIORITY: Exclude<
  OverallStatus,
  "operational" | "no_monitors"
>[] = ["major_outage", "degraded", "maintenance"];

export const canViewStatusPage = async (
  ctx: QueryCtx,
  organization: Doc<"organizations">
): Promise<boolean> =>
  organization.isPublic || (await isOrgMemberViewer(ctx, organization._id));

export const isShownOnStatusPage = (monitor: Doc<"statusMonitors">): boolean =>
  monitor.isPublic && monitor.status !== "paused";

export type ShownMonitor = Omit<Doc<"statusMonitors">, "status"> & {
  status: MonitorDisplayStatus;
};

export const withMaintenanceStatus = (
  monitors: Doc<"statusMonitors">[],
  activeMaintenances: Doc<"statusMaintenances">[]
): ShownMonitor[] =>
  monitors.map((monitor) => ({
    ...monitor,
    status: isUnderMaintenance(activeMaintenances, monitor._id)
      ? "maintenance"
      : monitor.status,
  }));

export const overallStatusOf = (
  shownMonitors: { status: MonitorDisplayStatus }[]
): OverallStatus => {
  if (shownMonitors.length === 0) {
    return "no_monitors";
  }
  return (
    OVERALL_STATUS_BY_PRIORITY.find((status) =>
      shownMonitors.some((monitor) => monitor.status === status)
    ) ?? "operational"
  );
};

export const isPublicNotice = (
  notice: { affectedMonitorIds: Id<"statusMonitors">[] },
  publicMonitorIds: Set<Id<"statusMonitors">>
): boolean =>
  notice.affectedMonitorIds.length === 0 ||
  notice.affectedMonitorIds.some((id) => publicMonitorIds.has(id));

export const affectedMonitorNames = (
  notice: { affectedMonitorIds: Id<"statusMonitors">[] },
  monitors: { _id: Id<"statusMonitors">; name: string }[]
): string[] =>
  monitors
    .filter((monitor) => notice.affectedMonitorIds.includes(monitor._id))
    .map((monitor) => monitor.name);

export const affectedMonitorIdsIn = (
  notice: { affectedMonitorIds: Id<"statusMonitors">[] },
  monitors: { _id: Id<"statusMonitors"> }[]
): Id<"statusMonitors">[] =>
  notice.affectedMonitorIds.filter((id) =>
    monitors.some((monitor) => monitor._id === id)
  );
