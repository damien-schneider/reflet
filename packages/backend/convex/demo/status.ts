import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { DemoContext } from "./people";
import { DAY, HOUR } from "./people";

const CHECK_INTERVAL_MINUTES = 60;
const CHECKS_PER_DAY = 24;
const HISTORY_DAYS = 90;
const MINUTE = 60 * 1000;

interface DemoMonitor {
  /** Failed checks (one hour each) by days ago. */
  downChecks?: Record<number, number>;
  group: string;
  name: string;
  responseTimeMs: number;
  url: string;
}

const MONITORS: DemoMonitor[] = [
  {
    downChecks: { 26: 2 },
    group: "Product",
    name: "Dashboard",
    responseTimeMs: 184,
    url: "https://example.com/dashboard",
  },
  {
    downChecks: { 41: 1, 9: 1 },
    group: "Product",
    name: "API",
    responseTimeMs: 96,
    url: "https://example.com/api",
  },
  {
    group: "Product",
    name: "Widget",
    responseTimeMs: 61,
    url: "https://example.com/widget.js",
  },
  {
    group: "Website",
    name: "Website",
    responseTimeMs: 142,
    url: "https://example.com",
  },
];

const insertUptime = async (
  ctx: MutationCtx,
  demo: DemoContext,
  {
    monitor,
    monitorId,
  }: { monitor: DemoMonitor; monitorId: Id<"statusMonitors"> }
) => {
  const today = demo.now - (demo.now % DAY);
  const checksToday = Math.floor(
    (demo.now - today) / (CHECK_INTERVAL_MINUTES * MINUTE)
  );
  for (let daysAgo = 0; daysAgo < HISTORY_DAYS; daysAgo += 1) {
    const checks = daysAgo === 0 ? checksToday : CHECKS_PER_DAY;
    await ctx.db.insert("statusUptimeDays", {
      bucketStart: today - daysAgo * DAY,
      checks,
      monitorId,
      responseTimeMsSum: checks * monitor.responseTimeMs,
      upChecks: Math.max(0, checks - (monitor.downChecks?.[daysAgo] ?? 0)),
    });
  }
};

const insertIncident = async (
  ctx: MutationCtx,
  demo: DemoContext,
  monitorId: Id<"statusMonitors">
) => {
  const startedAt = demo.now - 26 * DAY;
  const resolvedAt = startedAt + 2 * HOUR;
  const incidentId = await ctx.db.insert("statusIncidents", {
    affectedMonitorIds: [monitorId],
    autoDetected: true,
    createdAt: startedAt,
    organizationId: demo.organizationId,
    resolvedAt,
    severity: "major",
    startedAt,
    status: "resolved",
    title: "Dashboard did not load",
    updatedAt: resolvedAt,
  });
  await ctx.db.insert("statusIncidentUpdates", {
    createdAt: startedAt,
    incidentId,
    message: "The dashboard returns an error for some customers.",
    organizationId: demo.organizationId,
    status: "investigating",
  });
  await ctx.db.insert("statusIncidentUpdates", {
    createdAt: resolvedAt,
    incidentId,
    message: "A failed deploy was rolled back. Everything loads again.",
    organizationId: demo.organizationId,
    status: "resolved",
  });
};

export const seedStatus = async (ctx: MutationCtx, demo: DemoContext) => {
  const monitorIds: Id<"statusMonitors">[] = [];
  for (const [order, monitor] of MONITORS.entries()) {
    const monitorId = await ctx.db.insert("statusMonitors", {
      alertThreshold: 3,
      checkIntervalMinutes: CHECK_INTERVAL_MINUTES,
      consecutiveFailures: 0,
      createdAt: demo.now - 200 * DAY,
      groupName: monitor.group,
      isPublic: true,
      lastCheckedAt: demo.now,
      lastResponseTimeMs: monitor.responseTimeMs,
      name: monitor.name,
      order,
      organizationId: demo.organizationId,
      status: "operational",
      updatedAt: demo.now,
      url: monitor.url,
    });
    await insertUptime(ctx, demo, { monitor, monitorId });
    monitorIds.push(monitorId);
  }
  const [dashboardId] = monitorIds;
  if (dashboardId) {
    await insertIncident(ctx, demo, dashboardId);
    await ctx.db.insert("statusMaintenances", {
      affectedMonitorIds: [dashboardId],
      createdAt: demo.now - DAY,
      endsAt: demo.now + 3 * DAY + HOUR,
      message: "Reports may load slowly while we move the database.",
      organizationId: demo.organizationId,
      startsAt: demo.now + 3 * DAY,
      title: "Database upgrade",
      updatedAt: demo.now,
    });
  }
};
