import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { DemoContext } from "./people";
import { DAY, HOUR } from "./people";

const CHECK_INTERVAL_MINUTES = 60;
const CHECKS_PER_DAY = 24;
const HISTORY_DAYS = 90;
const MINUTE = 60 * 1000;
const SUBSCRIBERS = 128;

interface DemoMonitor {
  /** Failed checks (one hour each) by days ago. */
  downChecks?: Record<number, number>;
  group: string;
  name: string;
  responseTimeMs: number;
  /** Minutes the monitor answered slowly, by days ago. */
  slowMinutes?: Record<number, number>;
  url: string;
}

/** Real addresses that answer, so the first real check finds them up. */
const MONITORS: DemoMonitor[] = [
  {
    downChecks: { 26: 2 },
    group: "Product",
    name: "Dashboard",
    responseTimeMs: 184,
    url: "https://example.com/?page=dashboard",
  },
  {
    downChecks: { 41: 1, 9: 1 },
    group: "Product",
    name: "API",
    responseTimeMs: 96,
    url: "https://example.com/?page=api",
  },
  {
    group: "Product",
    name: "Widget",
    responseTimeMs: 61,
    slowMinutes: { 17: 10 },
    url: "https://example.com/?page=widget",
  },
  {
    group: "Website",
    name: "Website",
    responseTimeMs: 142,
    url: "https://example.com",
  },
];

/** How long the day was down or slow, starting at ten past nine UTC. */
const troubleOf = (monitor: DemoMonitor, daysAgo: number, dayStart: number) => {
  const downMs = (monitor.downChecks?.[daysAgo] ?? 0) * HOUR;
  const slowMs = (monitor.slowMinutes?.[daysAgo] ?? 0) * MINUTE;
  const troubleMs = downMs + slowMs;
  const startedAt = dayStart + 9 * HOUR + 10 * MINUTE;
  return {
    downMs,
    slowChecks: slowMs > 0 ? 1 : 0,
    slowMs,
    ...(troubleMs > 0
      ? {
          troubleEndedAt: startedAt + troubleMs,
          troublePeriods: 1,
          troubleStartedAt: startedAt,
        }
      : {}),
  };
};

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
    const bucketStart = today - daysAgo * DAY;
    await ctx.db.insert("statusUptimeDays", {
      ...troubleOf(monitor, daysAgo, bucketStart),
      bucketStart,
      checks,
      monitorId,
      responseTimeMsSum: checks * monitor.responseTimeMs,
      upChecks: Math.max(0, checks - (monitor.downChecks?.[daysAgo] ?? 0)),
    });
  }
};

/** A little up and down over the day, the same on every run. */
const latencyAt = (monitor: DemoMonitor, hour: number) =>
  Math.round(monitor.responseTimeMs * (1 + 0.18 * Math.sin(hour * 1.7)));

/** The last day, hour by hour, and each of its checks. */
const insertLastDay = async (
  ctx: MutationCtx,
  demo: DemoContext,
  {
    monitor,
    monitorId,
  }: { monitor: DemoMonitor; monitorId: Id<"statusMonitors"> }
) => {
  const thisHour = demo.now - (demo.now % HOUR);
  for (let hoursAgo = 0; hoursAgo < 24; hoursAgo += 1) {
    const responseTimeMs = latencyAt(monitor, hoursAgo);
    await ctx.db.insert("statusUptimeHours", {
      bucketStart: thisHour - hoursAgo * HOUR,
      checks: 1,
      monitorId,
      responseTimeMsSum: responseTimeMs,
      upChecks: 1,
    });
    await ctx.db.insert("statusChecks", {
      checkedAt: demo.now - hoursAgo * HOUR,
      isUp: true,
      monitorId,
      organizationId: demo.organizationId,
      responseTimeMs,
      statusCode: 200,
    });
  }
};

const insertIncident = async (
  ctx: MutationCtx,
  demo: DemoContext,
  monitorId: Id<"statusMonitors">
) => {
  const today = demo.now - (demo.now % DAY);
  const startedAt = today - 26 * DAY + 9 * HOUR + 10 * MINUTE;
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
    subscribersNotifiedAt: startedAt + 5 * MINUTE,
    subscribersNotifiedCount: SUBSCRIBERS,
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

const insertFollowers = async (ctx: MutationCtx, demo: DemoContext) => {
  for (let index = 0; index < SUBSCRIBERS; index += 1) {
    await ctx.db.insert("statusSubscribers", {
      email: `status-${index}@example.com`,
      organizationId: demo.organizationId,
      subscribedAt: demo.now - index * DAY,
      unsubscribeToken: `demo-${demo.organizationId}-${index}`,
    });
  }
};

export const seedStatus = async (ctx: MutationCtx, demo: DemoContext) => {
  const monitorIds: Id<"statusMonitors">[] = [];
  for (const [order, monitor] of MONITORS.entries()) {
    const monitorId = await ctx.db.insert("statusMonitors", {
      alertThreshold: 3,
      checkIntervalMinutes: CHECK_INTERVAL_MINUTES,
      consecutiveFailures: 0,
      createdAt: demo.now - 200 * DAY,
      degradedResponseTimeMs: 1000,
      // example.com only has a front page; its 404 keeps the demo healthy.
      expectedStatusCodes: [200, 404],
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
    await insertLastDay(ctx, demo, { monitor, monitorId });
    monitorIds.push(monitorId);
  }
  await insertFollowers(ctx, demo);
  await ctx.db.insert("statusAlertChannels", {
    createdAt: demo.now - 100 * DAY,
    kind: "webhook",
    label: "On-call pager",
    lastDelivery: { deliveredAt: demo.now - 26 * DAY },
    organizationId: demo.organizationId,
    url: "https://example.com/hooks/status-alerts",
  });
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
