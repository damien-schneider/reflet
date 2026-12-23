import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { tagColorValidator } from "../feedback/tag_colors";
import { removeStage } from "../organizations/stages/removal";
import { sortColumnsByLifecycle } from "../organizations/status_definitions";
import { organizationTables } from "../organizations/tableFields";
import { API_ACTOR_ID } from "../shared/actors";
import { apiError } from "../shared/api_errors";
import { feedbackStatus } from "../shared/validators";
import { requireOwned } from "./owned_record";

export const listStatuses = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const statuses = await ctx.db
      .query("organizationStatuses")
      .withIndex("by_org_order", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    return sortColumnsByLifecycle(statuses).map((s) => ({
      color: s.color,
      icon: s.icon,
      id: s._id,
      name: s.name,
      order: s.order,
      semanticStatus: s.semanticStatus,
    }));
  },
  returns: v.array(
    organizationTables.organizationStatuses.validator
      .pick("color", "icon", "name", "order", "semanticStatus")
      .extend({ id: v.id("organizationStatuses") })
  ),
});

export const createStatus = internalMutation({
  args: {
    color: tagColorValidator,
    icon: v.optional(v.string()),
    name: v.string(),
    organizationId: v.id("organizations"),
    semanticStatus: v.optional(feedbackStatus),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("organizationStatuses")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();
    const maxOrder = existing.reduce((max, s) => Math.max(max, s.order), -1);

    const now = Date.now();
    const id = await ctx.db.insert("organizationStatuses", {
      color: args.color,
      createdAt: now,
      icon: args.icon,
      name: args.name,
      order: maxOrder + 1,
      organizationId: args.organizationId,
      semanticStatus: args.semanticStatus ?? "open",
      updatedAt: now,
    });

    return { id };
  },
  returns: v.object({ id: v.id("organizationStatuses") }),
});

export const updateStatus = internalMutation({
  args: {
    color: v.optional(tagColorValidator),
    icon: v.optional(v.string()),
    name: v.optional(v.string()),
    organizationId: v.id("organizations"),
    statusId: v.id("organizationStatuses"),
  },
  handler: async (ctx, args) => {
    await requireOwned(ctx, "organizationStatuses", {
      id: args.statusId,
      organizationId: args.organizationId,
    });

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.name !== undefined) {
      updates.name = args.name;
    }
    if (args.color !== undefined) {
      updates.color = args.color;
    }
    if (args.icon !== undefined) {
      updates.icon = args.icon;
    }

    await ctx.db.patch(args.statusId, updates);
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

export const deleteStatus = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    statusId: v.id("organizationStatuses"),
  },
  handler: async (ctx, args) => {
    const status = await requireOwned(ctx, "organizationStatuses", {
      id: args.statusId,
      organizationId: args.organizationId,
    });

    const columns = await ctx.db
      .query("organizationStatuses")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();
    const replacement = columns.find(
      (column) =>
        column._id !== args.statusId &&
        column.semanticStatus === status.semanticStatus
    );
    if (!replacement) {
      throw apiError(
        "conflict",
        "This is the last stage of its kind. Keep at least one."
      );
    }

    await removeStage(ctx, status, {
      actorId: API_ACTOR_ID,
      source: "api",
      toStatusId: replacement._id,
    });
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});
