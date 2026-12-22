import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { loadLatencyByHour } from "../history";
import {
  incidentSeverity,
  incidentStatus,
  monitorStatus,
} from "../tableFields";
import { loadUpdatesNewestFirst } from "./incidents/incidentDetails";
import { isMaintenanceActive } from "./maintenanceWindows";
import { isSlowNow } from "./monitors/monitor_health";
import type { ShownMonitor } from "./visibility";
import {
  affectedMonitorIdsIn,
  affectedMonitorNames,
  overallStatusValidator,
  statusAmidIncidents,
  worstSeverityOf,
} from "./visibility";

const publicMonitorIds = v.array(v.id("statusMonitors"));

const publicUpdates = v.array(
  v.object({
    createdAt: v.number(),
    message: v.string(),
    status: incidentStatus,
  })
);

const publicIncidentFields = {
  _id: v.id("statusIncidents"),
  affectedMonitorIds: publicMonitorIds,
  affectedMonitors: v.array(v.string()),
  severity: incidentSeverity,
  startedAt: v.number(),
  title: v.string(),
  updates: publicUpdates,
};

const publicMonitor = v.object({
  _id: v.id("statusMonitors"),
  createdAt: v.number(),
  groupName: v.string(),
  /** The worst open incident that names it, null when none does. */
  incidentSeverity: v.union(incidentSeverity, v.null()),
  /** Answers, but slower than its threshold; tells "slow" from "failing" in `degraded`. */
  isSlow: v.boolean(),
  lastCheckedAt: v.union(v.number(), v.null()),
  lastResponseTimeMs: v.optional(v.number()),
  latencyByHour: v.array(
    v.object({ hourStart: v.number(), responseTimeMs: v.number() })
  ),
  name: v.string(),
  status: v.union(monitorStatus, v.literal("maintenance")),
});

export const publicStatusValidator = v.object({
  activeIncidents: v.array(
    v.object({
      ...publicIncidentFields,
      resolvedAt: v.null(),
      status: incidentStatus,
    })
  ),
  canSubscribe: v.boolean(),
  /** The latest check of any monitor shown; null before the first one. */
  lastCheckedAt: v.union(v.number(), v.null()),
  /** The latest check or incident post, whichever came last. */
  lastUpdatedAt: v.union(v.number(), v.null()),
  maintenances: v.array(
    v.object({
      _id: v.id("statusMaintenances"),
      affectedMonitorIds: publicMonitorIds,
      affectedMonitors: v.array(v.string()),
      endsAt: v.number(),
      isActive: v.boolean(),
      message: v.optional(v.string()),
      startsAt: v.number(),
      title: v.string(),
    })
  ),
  monitorGroups: v.array(
    v.object({ monitors: v.array(publicMonitor), name: v.string() })
  ),
  organizationId: v.id("organizations"),
  orgName: v.string(),
  overallStatus: overallStatusValidator,
});

export const publicPastIncidentValidator = v.object({
  ...publicIncidentFields,
  resolvedAt: v.optional(v.number()),
});

type NamedMonitor = Pick<Doc<"statusMonitors">, "_id" | "name">;

const toPublicIncident = (
  incident: Doc<"statusIncidents">,
  publicMonitors: NamedMonitor[]
) => ({
  _id: incident._id,
  affectedMonitorIds: affectedMonitorIdsIn(incident, publicMonitors),
  affectedMonitors: affectedMonitorNames(incident, publicMonitors),
  severity: incident.severity,
  startedAt: incident.startedAt,
  title: incident.title,
});

const loadPublicUpdatesNewestFirst = async (
  ctx: QueryCtx,
  incident: Doc<"statusIncidents">
): Promise<Infer<typeof publicUpdates>> =>
  (await loadUpdatesNewestFirst(ctx, incident._id)).map(
    ({ createdAt, message, status }) => ({ createdAt, message, status })
  );

export const loadPublicActiveIncident = async (
  ctx: QueryCtx,
  incident: Doc<"statusIncidents">,
  publicMonitors: NamedMonitor[]
) => ({
  ...toPublicIncident(incident, publicMonitors),
  resolvedAt: null,
  status: incident.status,
  updates: await loadPublicUpdatesNewestFirst(ctx, incident),
});

export const loadPublicPastIncident = async (
  ctx: QueryCtx,
  incident: Doc<"statusIncidents">,
  publicMonitors: NamedMonitor[]
): Promise<Infer<typeof publicPastIncidentValidator>> => ({
  ...toPublicIncident(incident, publicMonitors),
  resolvedAt: incident.resolvedAt,
  updates: (await loadPublicUpdatesNewestFirst(ctx, incident)).reverse(),
});

export const toPublicMaintenance = (
  maintenance: Doc<"statusMaintenances">,
  publicMonitors: NamedMonitor[],
  now: number
) => ({
  _id: maintenance._id,
  affectedMonitorIds: affectedMonitorIdsIn(maintenance, publicMonitors),
  affectedMonitors: affectedMonitorNames(maintenance, publicMonitors),
  endsAt: maintenance.endsAt,
  isActive: isMaintenanceActive(maintenance, now),
  message: maintenance.message,
  startsAt: maintenance.startsAt,
  title: maintenance.title,
});

export const loadPublicMonitor = async (
  ctx: QueryCtx,
  monitor: ShownMonitor,
  openIncidents: Doc<"statusIncidents">[]
): Promise<Infer<typeof publicMonitor>> => {
  const severity = worstSeverityOf(
    openIncidents.filter(({ affectedMonitorIds }) =>
      affectedMonitorIds.includes(monitor._id)
    )
  );
  return {
    _id: monitor._id,
    createdAt: monitor.createdAt,
    groupName: monitor.groupName ?? "Services",
    incidentSeverity: severity,
    isSlow: isSlowNow(monitor),
    lastCheckedAt: monitor.lastCheckedAt ?? null,
    lastResponseTimeMs: monitor.lastResponseTimeMs,
    latencyByHour: await loadLatencyByHour(ctx, monitor._id),
    name: monitor.name,
    status: statusAmidIncidents(monitor, severity),
  };
};

const latestOf = (times: (number | null | undefined)[]): number | null => {
  const known = times.filter((time) => typeof time === "number");
  return known.length === 0 ? null : Math.max(...known);
};

/** When the page last changed. Each incident post moves `updatedAt`. */
export const latestTimesOf = (
  monitors: Pick<Doc<"statusMonitors">, "lastCheckedAt">[],
  incidents: Pick<Doc<"statusIncidents">, "updatedAt">[]
) => {
  const lastCheckedAt = latestOf(
    monitors.map((monitor) => monitor.lastCheckedAt)
  );
  return {
    lastCheckedAt,
    lastUpdatedAt: latestOf([
      lastCheckedAt,
      ...incidents.map(({ updatedAt }) => updatedAt),
    ]),
  };
};
