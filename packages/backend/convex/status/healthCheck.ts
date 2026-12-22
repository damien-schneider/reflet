import { paginationOptsValidator } from "convex/server";
import type { Infer, ObjectType } from "convex/values";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { ActionCtx, MutationCtx } from "../_generated/server";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "../_generated/server";
import {
  DnsResolutionUnavailableError,
  describeFetchFailure,
  fetchPublicUrl,
} from "../shared/outbound/public_fetch";
import { recordUptimeSample } from "./history";
import {
  openOutageIncident,
  resolveOutageIncident,
} from "./lib/incidents/autoIncidents";
import {
  isUnderMaintenance,
  listActiveMaintenances,
} from "./lib/maintenanceWindows";
import type { CheckIntervalFloor } from "./lib/monitors/checkInterval";
import { loadCheckIntervalFloor } from "./lib/monitors/checkInterval";
import type {
  DueMonitor,
  ProbeResult,
  ProbeTarget,
} from "./lib/monitors/probe";
import {
  CHECK_TIMEOUT_MS,
  dueMonitor,
  judgeStatusCode,
  probeConfirmingFailure,
} from "./lib/monitors/probe";
import { coverageStartOf } from "./lib/uptime/day_trouble";
import type { monitorMethod } from "./tableFields";

const MONITOR_PAGE_SIZE = 200;
const CHECK_BATCH_SIZE = 10;
const HEAD_REJECTION_STATUS_CODES: Record<number, true> = {
  405: true,
  501: true,
};
// Checks land up to ~25s after the cron tick; without slack a 1-minute monitor runs every 2 minutes.
const DUE_TOLERANCE_MS = 45_000;

const dueMonitorsPage = v.object({
  continueCursor: v.string(),
  isDone: v.boolean(),
  monitors: v.array(dueMonitor),
});

export const getDueMonitorsPage = internalQuery({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const now = Date.now();
    const page = await ctx.db
      .query("statusMonitors")
      .paginate(args.paginationOpts);

    const checkIntervalFloors = new Map<
      Id<"organizations">,
      CheckIntervalFloor
    >();
    const checkIntervalFloorOf = async (
      orgId: Id<"organizations">
    ): Promise<CheckIntervalFloor> => {
      const cached = checkIntervalFloors.get(orgId);
      if (cached) {
        return cached;
      }
      const floor = await loadCheckIntervalFloor(ctx, orgId);
      checkIntervalFloors.set(orgId, floor);
      return floor;
    };

    const monitors: DueMonitor[] = [];
    for (const m of page.page) {
      if (m.status === "paused") {
        continue;
      }
      const checkIntervalFloor = await checkIntervalFloorOf(m.organizationId);
      const effectiveInterval = checkIntervalFloor(m.checkIntervalMinutes);
      const isDue =
        !m.lastCheckedAt ||
        now + DUE_TOLERANCE_MS >= m.lastCheckedAt + effectiveInterval * 60_000;
      if (isDue) {
        monitors.push({
          _id: m._id,
          bodyKeyword: m.bodyKeyword,
          checkIntervalMinutes: effectiveInterval,
          expectedStatusCodes: m.expectedStatusCodes,
          method: m.method,
          url: m.url,
        });
      }
    }
    return {
      continueCursor: page.continueCursor,
      isDone: page.isDone,
      monitors,
    };
  },
  returns: dueMonitorsPage,
});

const recordedProbe = {
  errorMessage: v.optional(v.string()),
  isUp: v.boolean(),
  responseTimeMs: v.optional(v.number()),
  statusCode: v.optional(v.number()),
};

const isSlowResponse = (
  monitor: Doc<"statusMonitors">,
  probe: ObjectType<typeof recordedProbe>
): boolean =>
  probe.isUp &&
  monitor.degradedResponseTimeMs !== undefined &&
  probe.responseTimeMs !== undefined &&
  probe.responseTimeMs > monitor.degradedResponseTimeMs;

const applyFailedCheck = async (
  ctx: MutationCtx,
  monitor: Doc<"statusMonitors">,
  check: { checkedAt: number; responseTimeMs?: number }
): Promise<void> => {
  const consecutiveFailures = monitor.consecutiveFailures + 1;
  await ctx.db.patch(monitor._id, {
    consecutiveFailures,
    lastCheckedAt: check.checkedAt,
    lastResponseTimeMs: check.responseTimeMs,
    status:
      consecutiveFailures >= monitor.alertThreshold
        ? "major_outage"
        : "degraded",
    updatedAt: check.checkedAt,
  });
  const needsIncident =
    consecutiveFailures >= monitor.alertThreshold &&
    monitor.outageReportedAt === undefined;
  if (needsIncident && (await openOutageIncident(ctx, monitor))) {
    await ctx.db.patch(monitor._id, { outageReportedAt: check.checkedAt });
  }
};

const applyPassedCheck = async (
  ctx: MutationCtx,
  monitor: Doc<"statusMonitors">,
  check: { checkedAt: number; isSlow: boolean; responseTimeMs?: number }
): Promise<void> => {
  await ctx.db.patch(monitor._id, {
    consecutiveFailures: 0,
    lastCheckedAt: check.checkedAt,
    lastResponseTimeMs: check.responseTimeMs,
    outageReportedAt: undefined,
    status: check.isSlow ? "degraded" : "operational",
    updatedAt: check.checkedAt,
  });
  await resolveOutageIncident(ctx, monitor, { reason: "monitor_recovered" });
};

export const recordCheck = internalMutation({
  args: {
    ...recordedProbe,
    /** The pace the monitor is really checked at, which the plan can slow down. */
    checkIntervalMinutes: v.optional(v.number()),
    monitorId: v.id("statusMonitors"),
  },
  handler: async (ctx, { checkIntervalMinutes, monitorId, ...probe }) => {
    const monitor = await ctx.db.get(monitorId);
    if (!monitor || monitor.status === "paused") {
      return null;
    }

    const checkedAt = Date.now();
    const activeMaintenances = await listActiveMaintenances(
      ctx,
      monitor.organizationId,
      checkedAt
    );
    const check = {
      ...probe,
      checkedAt,
      isSlow: isSlowResponse(monitor, probe),
      monitorId,
      underMaintenance: isUnderMaintenance(activeMaintenances, monitorId),
    };
    await ctx.db.insert("statusChecks", {
      ...check,
      organizationId: monitor.organizationId,
    });
    await recordUptimeSample(ctx, {
      ...check,
      coversSince: coverageStartOf(
        monitor,
        checkedAt,
        checkIntervalMinutes ?? monitor.checkIntervalMinutes
      ),
    });

    if (check.isUp) {
      await applyPassedCheck(ctx, monitor, check);
    } else {
      await applyFailedCheck(ctx, monitor, check);
    }
    return null;
  },
  returns: v.null(),
});

const probeOnce = async (
  monitor: ProbeTarget,
  method: Infer<typeof monitorMethod>
): Promise<ProbeResult | null> => {
  const startTime = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
  try {
    const { response, requestDurationMs } = await fetchPublicUrl(monitor.url, {
      method,
      signal: controller.signal,
    });
    await response.body?.cancel();
    return {
      ...judgeStatusCode(
        monitor.expectedStatusCodes,
        response.status,
        response.status >= 200 && response.status < 400
      ),
      responseTimeMs: requestDurationMs,
      statusCode: response.status,
    };
  } catch (error) {
    if (error instanceof DnsResolutionUnavailableError) {
      return null;
    }
    return {
      errorMessage: describeFetchFailure(error),
      isUp: false,
      responseTimeMs: Date.now() - startTime,
    };
  } finally {
    clearTimeout(timeout);
  }
};

export const probeMonitor = (
  monitor: ProbeTarget
): Promise<ProbeResult | null> => {
  const method = monitor.method ?? "HEAD";
  return probeConfirmingFailure((failedProbe) => {
    const serverRejectedHead =
      method === "HEAD" &&
      failedProbe?.statusCode !== undefined &&
      HEAD_REJECTION_STATUS_CODES[failedProbe.statusCode] === true;
    return probeOnce(monitor, serverRejectedHead ? "GET" : method);
  });
};

const checkMonitor = async (
  ctx: ActionCtx,
  monitor: DueMonitor
): Promise<void> => {
  const probe = await probeMonitor(monitor);
  if (probe) {
    await ctx.runMutation(internal.status.healthCheck.recordCheck, {
      ...probe,
      checkIntervalMinutes: monitor.checkIntervalMinutes,
      monitorId: monitor._id,
    });
  }
};

export const checkMonitorBatch = internalAction({
  args: { monitors: v.array(dueMonitor) },
  handler: async (ctx, args) => {
    await Promise.all(args.monitors.map((m) => checkMonitor(ctx, m)));
  },
  returns: v.null(),
});

const inCheckBatches = (monitors: DueMonitor[]): DueMonitor[][] =>
  Array.from(
    { length: Math.ceil(monitors.length / CHECK_BATCH_SIZE) },
    (_, i) => monitors.slice(i * CHECK_BATCH_SIZE, (i + 1) * CHECK_BATCH_SIZE)
  );

export const runHealthChecks = internalAction({
  args: {},
  handler: async (ctx) => {
    let cursor: string | null = null;
    let isDone = false;
    while (!isDone) {
      const page: Infer<typeof dueMonitorsPage> = await ctx.runQuery(
        internal.status.healthCheck.getDueMonitorsPage,
        { paginationOpts: { cursor, numItems: MONITOR_PAGE_SIZE } }
      );
      const keywordMonitors = page.monitors.filter(
        (m) => m.bodyKeyword !== undefined
      );
      const statusMonitors = page.monitors.filter(
        (m) => m.bodyKeyword === undefined
      );
      for (const monitors of inCheckBatches(statusMonitors)) {
        await ctx.scheduler.runAfter(
          0,
          internal.status.healthCheck.checkMonitorBatch,
          { monitors }
        );
      }
      for (const monitors of inCheckBatches(keywordMonitors)) {
        await ctx.scheduler.runAfter(
          0,
          internal.status.keywordProbe.checkKeywordMonitors,
          { monitors }
        );
      }
      cursor = page.continueCursor;
      isDone = page.isDone;
    }
  },
  returns: v.null(),
});
