import type { ObjectType } from "convex/values";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { getOrgTier } from "../billing/org_subscription";
import { PLAN_LIMITS } from "../billing/plan_limits";
import { requireOrgAdmin, requireOrgMember } from "../shared/access";
import { MAX_TITLE_LENGTH } from "../shared/constants";
import { assertPublicHttpUrl } from "../shared/outbound/public_fetch";
import { loadLatencyByHour } from "./history";
import { resolveOutageIncident } from "./lib/incidents/autoIncidents";
import { listActiveMaintenances } from "./lib/maintenanceWindows";
import {
  DEFAULT_CHECK_INTERVAL_MINUTES,
  loadCheckIntervalFloor,
} from "./lib/monitors/checkInterval";
import {
  assertKeywordExpectsSuccess,
  parseBodyKeyword,
  parseExpectedStatusCodes,
  parseGroupName,
} from "./lib/monitors/monitorInput";
import { sortInDisplayOrder } from "./lib/monitors/monitorOrder";
import { listOrgMonitors } from "./lib/monitors/orgMonitors";
import {
  recentCheckValidator,
  toRecentCheck,
} from "./lib/monitors/recentChecks";
import { parseRequiredText } from "./lib/requiredText";
import {
  loadUptimeBarsByMonitor,
  uptimeBarsValidator,
} from "./lib/uptime/uptime_bars";
import {
  canViewStatusPage,
  isShownOnStatusPage,
  overallStatusOf,
  overallStatusValidator,
  withMaintenanceStatus,
} from "./lib/visibility";
import { monitorMethod, statusTables } from "./tableFields";

const DEFAULT_CHECKS_LISTED = 20;
const MAX_CHECKS_LISTED = 100;

const listedMonitor = v.object({
  ...statusTables.statusMonitors.validator.fields,
  _creationTime: v.number(),
  _id: v.id("statusMonitors"),
  latencyByHour: v.array(
    v.object({ hourStart: v.number(), responseTimeMs: v.number() })
  ),
});

/** Monitors paused before the date was stored: their last check came just before. */
const pausedAtOf = (monitor: Doc<"statusMonitors">): number | undefined =>
  monitor.status === "paused"
    ? (monitor.pausedAt ?? monitor.lastCheckedAt ?? monitor.updatedAt)
    : undefined;

export const listMonitors = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const monitors = await listOrgMonitors(ctx, args.organizationId);
    const checkIntervalFloor = await loadCheckIntervalFloor(
      ctx,
      args.organizationId
    );
    const activeMaintenances = await listActiveMaintenances(
      ctx,
      args.organizationId,
      Date.now()
    );

    return {
      monitors: await Promise.all(
        sortInDisplayOrder(monitors).map(async (monitor) => ({
          ...monitor,
          checkIntervalMinutes: checkIntervalFloor(
            monitor.checkIntervalMinutes
          ),
          latencyByHour: await loadLatencyByHour(ctx, monitor._id),
          pausedAt: pausedAtOf(monitor),
        }))
      ),
      overallStatus: overallStatusOf(
        withMaintenanceStatus(
          monitors.filter((monitor) => monitor.status !== "paused"),
          activeMaintenances
        )
      ),
    };
  },
  returns: v.object({
    monitors: v.array(listedMonitor),
    overallStatus: overallStatusValidator,
  }),
});

export const getAggregateStatus = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const organization = await ctx.db.get(args.organizationId);
    if (!(organization && (await canViewStatusPage(ctx, organization)))) {
      return { status: "no_monitors" as const };
    }
    const monitors = await listOrgMonitors(ctx, args.organizationId);
    const activeMaintenances = await listActiveMaintenances(
      ctx,
      args.organizationId,
      Date.now()
    );
    return {
      status: overallStatusOf(
        withMaintenanceStatus(
          monitors.filter(isShownOnStatusPage),
          activeMaintenances
        )
      ),
    };
  },
  returns: v.object({ status: overallStatusValidator }),
});

export const getMonitorsUptimeBars = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const monitors = await listOrgMonitors(ctx, args.organizationId);

    return await loadUptimeBarsByMonitor(ctx, monitors);
  },
  returns: uptimeBarsValidator,
});

/** Newest first. Single checks are kept for two days; older days only have totals. */
export const listRecentChecks = query({
  args: { limit: v.optional(v.number()), monitorId: v.id("statusMonitors") },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor) {
      throw new Error("Monitor not found");
    }
    await requireOrgMember(ctx, monitor.organizationId);
    const checks = await ctx.db
      .query("statusChecks")
      .withIndex("by_monitor_time", (q) => q.eq("monitorId", args.monitorId))
      .order("desc")
      .take(Math.min(args.limit ?? DEFAULT_CHECKS_LISTED, MAX_CHECKS_LISTED));
    return checks.map(toRecentCheck);
  },
  returns: v.array(recentCheckValidator),
});

const createMonitorArgs = {
  alertThreshold: v.optional(v.number()),
  bodyKeyword: v.optional(v.string()),
  checkIntervalMinutes: v.optional(v.number()),
  degradedResponseTimeMs: v.optional(v.number()),
  expectedStatusCodes: v.optional(v.array(v.number())),
  groupName: v.optional(v.string()),
  isPublic: v.optional(v.boolean()),
  method: v.optional(monitorMethod),
  name: v.string(),
  organizationId: v.id("organizations"),
  url: v.string(),
};

const assertRoomForMonitor = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<void> => {
  const { maxMonitors } = PLAN_LIMITS[await getOrgTier(ctx, organizationId)];
  const existing = await ctx.db
    .query("statusMonitors")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(maxMonitors);
  if (existing.length >= maxMonitors) {
    throw new ConvexError(
      `Your plan allows up to ${maxMonitors} monitors. Remove one or upgrade to add more.`
    );
  }
};

export const insertMonitor = async (
  ctx: MutationCtx,
  args: ObjectType<typeof createMonitorArgs>
): Promise<Id<"statusMonitors">> => {
  const name = parseRequiredText(args.name, MAX_TITLE_LENGTH, "Name");
  assertPublicHttpUrl(args.url);
  const bodyKeyword = parseBodyKeyword(args.bodyKeyword);
  const expectedStatusCodes = parseExpectedStatusCodes(
    args.expectedStatusCodes
  );
  assertKeywordExpectsSuccess({ bodyKeyword, expectedStatusCodes });

  await assertRoomForMonitor(ctx, args.organizationId);

  const now = Date.now();
  const checkIntervalFloor = await loadCheckIntervalFloor(
    ctx,
    args.organizationId
  );

  return await ctx.db.insert("statusMonitors", {
    alertThreshold: args.alertThreshold ?? 3,
    bodyKeyword,
    checkIntervalMinutes: checkIntervalFloor(
      args.checkIntervalMinutes ?? DEFAULT_CHECK_INTERVAL_MINUTES
    ),
    consecutiveFailures: 0,
    createdAt: now,
    expectedStatusCodes,
    groupName: parseGroupName(args.groupName),
    isPublic: args.isPublic ?? true,
    method: args.method,
    name,
    organizationId: args.organizationId,
    status: "operational",
    updatedAt: now,
    url: args.url,
    ...slowThresholdChange(args.degradedResponseTimeMs),
  });
};

export const createMonitor = mutation({
  args: createMonitorArgs,
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "create monitors");
    return await insertMonitor(ctx, args);
  },
  returns: v.id("statusMonitors"),
});

const monitorChangeFields = {
  alertThreshold: v.optional(v.number()),
  bodyKeyword: v.optional(v.union(v.string(), v.null())),
  checkIntervalMinutes: v.optional(v.number()),
  degradedResponseTimeMs: v.optional(v.union(v.number(), v.null())),
  expectedStatusCodes: v.optional(v.union(v.array(v.number()), v.null())),
  groupName: v.optional(v.union(v.string(), v.null())),
  groupOrder: v.optional(v.number()),
  isPublic: v.optional(v.boolean()),
  method: v.optional(monitorMethod),
  name: v.optional(v.string()),
  order: v.optional(v.number()),
  url: v.optional(v.string()),
};

const responseAssertionChanges = ({
  bodyKeyword,
  expectedStatusCodes,
}: Pick<
  ObjectType<typeof monitorChangeFields>,
  "bodyKeyword" | "expectedStatusCodes"
>): Partial<Doc<"statusMonitors">> => ({
  ...(bodyKeyword === undefined
    ? {}
    : { bodyKeyword: parseBodyKeyword(bodyKeyword) }),
  ...(expectedStatusCodes === undefined
    ? {}
    : { expectedStatusCodes: parseExpectedStatusCodes(expectedStatusCodes) }),
});

const slowThresholdChange = (
  degradedResponseTimeMs?: number | null
): Partial<Doc<"statusMonitors">> => {
  if (degradedResponseTimeMs === undefined) {
    return {};
  }
  if (degradedResponseTimeMs !== null && !(degradedResponseTimeMs > 0)) {
    throw new ConvexError(
      "Slow response threshold must be a positive duration"
    );
  }
  return { degradedResponseTimeMs: degradedResponseTimeMs ?? undefined };
};

export const updateMonitor = mutation({
  args: { ...monitorChangeFields, monitorId: v.id("statusMonitors") },
  handler: async (ctx, { monitorId, ...changes }) => {
    const {
      bodyKeyword,
      checkIntervalMinutes,
      degradedResponseTimeMs,
      expectedStatusCodes,
      groupName,
      name,
      ...updates
    } = changes;
    const monitor = await ctx.db.get(monitorId);
    if (!monitor) {
      throw new Error("Monitor not found");
    }
    await requireOrgAdmin(ctx, monitor.organizationId, "update monitors");

    if (updates.url !== undefined) {
      assertPublicHttpUrl(updates.url);
    }
    const assertionChanges = responseAssertionChanges({
      bodyKeyword,
      expectedStatusCodes,
    });
    assertKeywordExpectsSuccess({ ...monitor, ...assertionChanges });

    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([, val]) => val !== undefined)
    );
    const checkIntervalFloor = await loadCheckIntervalFloor(
      ctx,
      monitor.organizationId
    );

    await ctx.db.patch(monitorId, {
      ...filtered,
      ...assertionChanges,
      ...(name === undefined
        ? {}
        : { name: parseRequiredText(name, MAX_TITLE_LENGTH, "Name") }),
      ...(groupName === undefined
        ? {}
        : { groupName: parseGroupName(groupName) }),
      ...(checkIntervalMinutes === undefined
        ? {}
        : { checkIntervalMinutes: checkIntervalFloor(checkIntervalMinutes) }),
      ...slowThresholdChange(degradedResponseTimeMs),
      updatedAt: Date.now(),
    });
    return null;
  },
  returns: v.null(),
});

export const setMonitorPaused = mutation({
  args: { monitorId: v.id("statusMonitors"), paused: v.boolean() },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor) {
      throw new Error("Monitor not found");
    }
    await requireOrgAdmin(ctx, monitor.organizationId, "pause monitors");

    const now = Date.now();
    await ctx.db.patch(args.monitorId, {
      consecutiveFailures: 0,
      outageReportedAt: undefined,
      updatedAt: now,
      ...(args.paused
        ? { pausedAt: monitor.pausedAt ?? now, status: "paused" }
        : { pausedAt: undefined, resumedAt: now, status: "operational" }),
    });
    if (args.paused) {
      await resolveOutageIncident(ctx, monitor, "monitoring_paused");
    }
    return null;
  },
  returns: v.null(),
});

export const deleteMonitor = mutation({
  args: { monitorId: v.id("statusMonitors") },
  handler: async (ctx, args) => {
    const monitor = await ctx.db.get(args.monitorId);
    if (!monitor) {
      throw new Error("Monitor not found");
    }

    await requireOrgAdmin(ctx, monitor.organizationId, "delete monitors");

    await resolveOutageIncident(ctx, monitor, "monitor_deleted");
    await ctx.db.delete(args.monitorId);
    await ctx.scheduler.runAfter(
      0,
      internal.status.history.purgeMonitorHistory,
      { monitorId: args.monitorId }
    );
    return null;
  },
  returns: v.null(),
});
