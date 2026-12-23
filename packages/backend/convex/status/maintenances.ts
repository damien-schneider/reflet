import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation, mutation, query } from "../_generated/server";
import { orgPublicBaseUrl } from "../domains/publicUrl";
import { requireOrgAdmin, requireOrgMember } from "../shared/access";
import { MAX_TITLE_LENGTH } from "../shared/constants";
import { goneError } from "../shared/gone";
import {
  notifySubscribers,
  publicMonitorNamesFor,
} from "./incidentNotifications";
import { openOutageIncident } from "./lib/incidents/autoIncidents";
import {
  parseChangedWindow,
  parseMaintenanceMessage,
} from "./lib/maintenanceInput";
import {
  isMaintenanceActive,
  isUnderMaintenance,
  listUnfinishedMaintenances,
} from "./lib/maintenanceWindows";
import {
  listOrgMonitors,
  parseOwnMonitorIds,
} from "./lib/monitors/orgMonitors";
import { parseRequiredText } from "./lib/requiredText";
import { affectedMonitorIdsIn, affectedMonitorNames } from "./lib/visibility";

const reportOutagesLeftByMaintenance = async (
  ctx: MutationCtx,
  maintenance: Doc<"statusMaintenances">
): Promise<void> => {
  const monitors = await listOrgMonitors(ctx, maintenance.organizationId);
  const monitorsStillDown = monitors.filter(
    (monitor) =>
      monitor.status === "major_outage" &&
      isUnderMaintenance([maintenance], monitor._id)
  );
  for (const monitor of monitorsStillDown) {
    await openOutageIncident(ctx, monitor);
  }
};

const announceToSubscribers = async (
  ctx: MutationCtx,
  maintenance: Omit<
    Doc<"statusMaintenances">,
    "_creationTime" | "_id" | "createdAt" | "updatedAt"
  >
): Promise<void> => {
  const organization = await ctx.db.get(maintenance.organizationId);
  if (!organization) {
    return;
  }
  const publicMonitorNames = await publicMonitorNamesFor(
    ctx,
    organization,
    maintenance
  );
  if (!publicMonitorNames) {
    return;
  }
  await notifySubscribers(ctx, organization._id, {
    notice: {
      email: {
        affectedMonitorNames: publicMonitorNames,
        endsAt: maintenance.endsAt,
        message: maintenance.message,
        organizationName: organization.name,
        startsAt: maintenance.startsAt,
        statusPageUrl: `${orgPublicBaseUrl(organization)}/status`,
        title: maintenance.title,
      },
      kind: "maintenance",
    },
  });
};

const scheduleWindowClose = async (
  ctx: MutationCtx,
  maintenanceId: Id<"statusMaintenances">,
  endsAt: number
): Promise<void> => {
  await ctx.scheduler.runAt(
    endsAt,
    internal.status.maintenances.closeMaintenanceWindow,
    { endsAt, maintenanceId }
  );
};

export const listMaintenances = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);

    const now = Date.now();
    const maintenances = await listUnfinishedMaintenances(
      ctx,
      args.organizationId,
      now
    );
    const monitors = await listOrgMonitors(ctx, args.organizationId);

    return maintenances
      .sort((a, b) => a.startsAt - b.startsAt)
      .map((maintenance) => ({
        _id: maintenance._id,
        affectedMonitorIds: affectedMonitorIdsIn(maintenance, monitors),
        affectedMonitors: affectedMonitorNames(maintenance, monitors),
        endsAt: maintenance.endsAt,
        isActive: isMaintenanceActive(maintenance, now),
        message: maintenance.message,
        startsAt: maintenance.startsAt,
        title: maintenance.title,
      }));
  },
  returns: v.array(
    v.object({
      _id: v.id("statusMaintenances"),
      /** Both lists are empty when the whole product is affected. */
      affectedMonitorIds: v.array(v.id("statusMonitors")),
      affectedMonitors: v.array(v.string()),
      endsAt: v.number(),
      isActive: v.boolean(),
      message: v.optional(v.string()),
      startsAt: v.number(),
      title: v.string(),
    })
  ),
});

export const scheduleMaintenance = mutation({
  args: {
    affectedMonitorIds: v.array(v.id("statusMonitors")),
    endsAt: v.number(),
    message: v.optional(v.string()),
    organizationId: v.id("organizations"),
    startsAt: v.number(),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "schedule maintenance");

    const title = parseRequiredText(args.title, MAX_TITLE_LENGTH, "Title");
    const message = parseMaintenanceMessage(args.message);

    const now = Date.now();
    const startsAt = Math.max(args.startsAt, now);
    if (args.endsAt <= startsAt) {
      throw new ConvexError("Maintenance must end after it starts");
    }

    const maintenance = {
      affectedMonitorIds: await parseOwnMonitorIds(
        ctx,
        args.organizationId,
        args.affectedMonitorIds
      ),
      endsAt: args.endsAt,
      message,
      organizationId: args.organizationId,
      startsAt,
      title,
    };
    const maintenanceId = await ctx.db.insert("statusMaintenances", {
      ...maintenance,
      createdAt: now,
      updatedAt: now,
    });
    await scheduleWindowClose(ctx, maintenanceId, args.endsAt);
    await announceToSubscribers(ctx, maintenance);
    return maintenanceId;
  },
  returns: v.id("statusMaintenances"),
});

const loadManagedMaintenance = async (
  ctx: MutationCtx,
  maintenanceId: Id<"statusMaintenances">,
  action: string
): Promise<Doc<"statusMaintenances">> => {
  const maintenance = await ctx.db.get(maintenanceId);
  if (!maintenance) {
    throw goneError("maintenance");
  }
  await requireOrgAdmin(ctx, maintenance.organizationId, action);
  return maintenance;
};

/** Fields left out stay as they are. Subscribers are emailed the new window only on request. */
export const updateMaintenance = mutation({
  args: {
    affectedMonitorIds: v.optional(v.array(v.id("statusMonitors"))),
    endsAt: v.optional(v.number()),
    maintenanceId: v.id("statusMaintenances"),
    message: v.optional(v.union(v.string(), v.null())),
    notifySubscribers: v.optional(v.boolean()),
    startsAt: v.optional(v.number()),
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const current = await loadManagedMaintenance(
      ctx,
      args.maintenanceId,
      "change maintenance"
    );
    const now = Date.now();
    const changed = {
      ...current,
      ...parseChangedWindow(current, args, now),
      ...(args.title === undefined
        ? {}
        : { title: parseRequiredText(args.title, MAX_TITLE_LENGTH, "Title") }),
      ...(args.message === undefined
        ? {}
        : { message: parseMaintenanceMessage(args.message) }),
      ...(args.affectedMonitorIds === undefined
        ? {}
        : {
            affectedMonitorIds: await parseOwnMonitorIds(
              ctx,
              current.organizationId,
              args.affectedMonitorIds
            ),
          }),
      updatedAt: now,
    };
    await ctx.db.replace(args.maintenanceId, changed);

    if (changed.endsAt !== current.endsAt) {
      await scheduleWindowClose(ctx, args.maintenanceId, changed.endsAt);
    }
    if (isMaintenanceActive(current, now)) {
      await reportOutagesLeftByMaintenance(ctx, current);
    }
    if (args.notifySubscribers) {
      await announceToSubscribers(ctx, changed);
    }
    return null;
  },
  returns: v.null(),
});

export const cancelMaintenance = mutation({
  args: { maintenanceId: v.id("statusMaintenances") },
  handler: async (ctx, args) => {
    const maintenance = await loadManagedMaintenance(
      ctx,
      args.maintenanceId,
      "cancel maintenance"
    );

    const now = Date.now();
    if (maintenance.endsAt <= now) {
      throw new ConvexError("Maintenance has already ended");
    }
    if (maintenance.startsAt > now) {
      await ctx.db.delete(args.maintenanceId);
      return null;
    }
    await ctx.db.patch(args.maintenanceId, { endsAt: now, updatedAt: now });
    await reportOutagesLeftByMaintenance(ctx, maintenance);
    return null;
  },
  returns: v.null(),
});

export const closeMaintenanceWindow = internalMutation({
  args: { endsAt: v.number(), maintenanceId: v.id("statusMaintenances") },
  handler: async (ctx, args) => {
    const maintenance = await ctx.db.get(args.maintenanceId);
    const closesAsScheduled = maintenance?.endsAt === args.endsAt;
    if (maintenance && closesAsScheduled) {
      await reportOutagesLeftByMaintenance(ctx, maintenance);
    }
    return null;
  },
  returns: v.null(),
});
