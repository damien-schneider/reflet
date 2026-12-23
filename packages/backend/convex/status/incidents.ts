import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { requireOrgAdmin, requireOrgMember } from "../shared/access";
import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from "../shared/constants";
import { goneError } from "../shared/gone";
import { firstOfLastUtcDays } from "../shared/utc_time";
import { notifyIncidentChange } from "./incidentNotifications";
import { listActiveIncidents } from "./lib/incidents/activeIncidents";
import {
  incidentDetailsValidator,
  loadIncidentDetails,
} from "./lib/incidents/incidentDetails";
import { parseOwnMonitorIds } from "./lib/monitors/orgMonitors";
import { parseRequiredText } from "./lib/requiredText";
import { incidentSeverity, incidentStatus } from "./tableFields";

const MAX_PAGE_SIZE = 50;
const MAX_COUNTED_INCIDENTS = 500;

const incidentsNewestFirst = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  days: number | undefined
) =>
  ctx.db
    .query("statusIncidents")
    .withIndex("by_org_created", (q) =>
      q
        .eq("organizationId", organizationId)
        .gte("createdAt", days === undefined ? 0 : firstOfLastUtcDays(days))
    )
    .order("desc");

export const getActiveIncidents = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const incidents = await listActiveIncidents(ctx, args.organizationId);
    return await Promise.all(
      incidents.map((incident) => loadIncidentDetails(ctx, incident))
    );
  },
  returns: v.array(incidentDetailsValidator),
});

/** Open and past incidents, newest first; `days` counts whole UTC days, today included. */
export const listIncidents = query({
  args: {
    days: v.optional(v.number()),
    organizationId: v.id("organizations"),
    paginationOpts: paginationOptsValidator,
    resolvedOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const incidents = incidentsNewestFirst(ctx, args.organizationId, args.days);
    const wanted = args.resolvedOnly
      ? incidents.filter((q) => q.eq(q.field("status"), "resolved"))
      : incidents;
    const result = await wanted.paginate({
      ...args.paginationOpts,
      numItems: Math.min(args.paginationOpts.numItems, MAX_PAGE_SIZE),
    });
    return {
      ...result,
      page: await Promise.all(
        result.page.map((incident) => loadIncidentDetails(ctx, incident))
      ),
    };
  },
  returns: paginationResultValidator(incidentDetailsValidator),
});

export const getIncidentCounts = query({
  args: { days: v.number(), organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const active = await listActiveIncidents(ctx, args.organizationId);
    const inPeriod = await incidentsNewestFirst(
      ctx,
      args.organizationId,
      args.days
    ).take(MAX_COUNTED_INCIDENTS + 1);
    const counted = inPeriod.slice(0, MAX_COUNTED_INCIDENTS);
    return {
      active: active.length,
      inPeriod: counted.length,
      isCapped: inPeriod.length > MAX_COUNTED_INCIDENTS,
      resolvedInPeriod: counted.filter(({ status }) => status === "resolved")
        .length,
    };
  },
  returns: v.object({
    /** Still open, whenever they started. */
    active: v.number(),
    inPeriod: v.number(),
    /** True when the period has more incidents than were counted. */
    isCapped: v.boolean(),
    resolvedInPeriod: v.number(),
  }),
});

export const createIncident = mutation({
  args: {
    affectedMonitorIds: v.array(v.id("statusMonitors")),
    message: v.string(),
    organizationId: v.id("organizations"),
    severity: incidentSeverity,
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireOrgAdmin(
      ctx,
      args.organizationId,
      "declare incidents"
    );
    const title = parseRequiredText(args.title, MAX_TITLE_LENGTH, "Title");
    const message = parseRequiredText(
      args.message,
      MAX_DESCRIPTION_LENGTH,
      "Message"
    );

    const affectedMonitorIds = await parseOwnMonitorIds(
      ctx,
      args.organizationId,
      args.affectedMonitorIds
    );

    const now = Date.now();

    const incidentId = await ctx.db.insert("statusIncidents", {
      affectedMonitorIds,
      autoDetected: false,
      createdAt: now,
      organizationId: args.organizationId,
      severity: args.severity,
      startedAt: now,
      status: "investigating",
      title,
      updatedAt: now,
    });

    const updateId = await ctx.db.insert("statusIncidentUpdates", {
      createdAt: now,
      incidentId,
      message,
      organizationId: args.organizationId,
      status: "investigating",
    });
    await notifyIncidentChange(ctx, {
      actorId: user._id,
      incidentId,
      updateId,
    });

    return incidentId;
  },
  returns: v.id("statusIncidents"),
});

export const postIncidentUpdate = mutation({
  args: {
    incidentId: v.id("statusIncidents"),
    message: v.string(),
    status: incidentStatus,
  },
  handler: async (ctx, args) => {
    const incident = await ctx.db.get(args.incidentId);
    if (!incident) {
      throw goneError("incident");
    }

    const { user } = await requireOrgAdmin(
      ctx,
      incident.organizationId,
      "post incident updates"
    );
    const message = parseRequiredText(
      args.message,
      MAX_DESCRIPTION_LENGTH,
      "Message"
    );

    const now = Date.now();

    await ctx.db.patch(args.incidentId, {
      resolvedAt: args.status === "resolved" ? now : undefined,
      status: args.status,
      updatedAt: now,
    });

    const updateId = await ctx.db.insert("statusIncidentUpdates", {
      createdAt: now,
      incidentId: args.incidentId,
      message,
      organizationId: incident.organizationId,
      status: args.status,
    });
    await notifyIncidentChange(ctx, {
      actorId: user._id,
      incidentId: args.incidentId,
      updateId,
    });
    return null;
  },
  returns: v.null(),
});
