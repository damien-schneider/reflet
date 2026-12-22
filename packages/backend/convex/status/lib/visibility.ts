import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { isOrgMemberViewer } from "../../shared/access";
import type { incidentSeverity, monitorStatus } from "../tableFields";
import { isUnderMaintenance } from "./maintenanceWindows";

type MonitorDisplayStatus = Infer<typeof monitorStatus> | "maintenance";
type IncidentSeverity = Infer<typeof incidentSeverity>;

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

const SEVERITIES_WORST_FIRST = [
  "critical",
  "major",
  "minor",
] as const satisfies IncidentSeverity[];

export const worstSeverityOf = (
  incidents: { severity: IncidentSeverity }[]
): IncidentSeverity | null =>
  SEVERITIES_WORST_FIRST.find((severity) =>
    incidents.some((incident) => incident.severity === severity)
  ) ?? null;

/** Critical is declared as "nobody can use it", the others leave part of it working. */
const STATUS_OF_SEVERITY = {
  critical: "major_outage",
  major: "degraded",
  minor: "degraded",
} as const satisfies Record<IncidentSeverity, OverallStatus>;

const worstOf = (
  statuses: MonitorDisplayStatus[],
  severity: IncidentSeverity | null
) => {
  const known = severity
    ? [...statuses, STATUS_OF_SEVERITY[severity]]
    : statuses;
  return OVERALL_STATUS_BY_PRIORITY.find((status) => known.includes(status));
};

/** What people read beside a service. An open incident weighs more than a passed check. */
export const statusAmidIncidents = (
  { status }: ShownMonitor,
  severity: IncidentSeverity | null
): MonitorDisplayStatus => worstOf([status], severity) ?? status;

export const overallStatusOf = (
  shownMonitors: { status: MonitorDisplayStatus }[],
  openIncidents: { severity: IncidentSeverity }[]
): OverallStatus => {
  const worst = worstOf(
    shownMonitors.map(({ status }) => status),
    worstSeverityOf(openIncidents)
  );
  return worst ?? (shownMonitors.length === 0 ? "no_monitors" : "operational");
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
