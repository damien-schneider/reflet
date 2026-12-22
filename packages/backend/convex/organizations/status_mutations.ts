import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { mutation } from "../_generated/server";
import { tagColorValidator } from "../feedback/tag_colors";
import { requireOrgAdmin } from "../shared/access";
import { feedbackStatus } from "../shared/validators";
import { MAX_STAGES, sortColumnsByLifecycle } from "./status_definitions";
import {
  handOverRequests,
  movePhaseOfRequests,
  repointScheduledReleases,
} from "./status_requests";

const requireStatusName = (name: string): string => {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Status name can’t be empty");
  }
  return trimmed;
};

const requireStatus = async (
  ctx: MutationCtx,
  id: Id<"organizationStatuses">
): Promise<Doc<"organizationStatuses">> => {
  const status = await ctx.db.get(id);
  if (!status) {
    throw new Error("Status not found");
  }
  return status;
};

const stagesOf = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizationStatuses">[]> =>
  ctx.db
    .query("organizationStatuses")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_STAGES);

export const create = mutation({
  args: {
    color: tagColorValidator,
    icon: v.optional(v.string()),
    name: v.string(),
    organizationId: v.id("organizations"),
    semanticStatus: v.optional(feedbackStatus),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "create statuses");
    const stages = await stagesOf(ctx, args.organizationId);
    if (stages.length >= MAX_STAGES) {
      throw new ConvexError(`A workspace can have up to ${MAX_STAGES} stages`);
    }

    const now = Date.now();
    return await ctx.db.insert("organizationStatuses", {
      color: args.color,
      createdAt: now,
      icon: args.icon,
      name: requireStatusName(args.name),
      order: stages.reduce((max, stage) => Math.max(max, stage.order), -1) + 1,
      organizationId: args.organizationId,
      semanticStatus: args.semanticStatus ?? "open",
      updatedAt: now,
    });
  },
  returns: v.id("organizationStatuses"),
});

/** `semanticStatus` is the phase. Changing it takes the requests of the stage along. */
export const update = mutation({
  args: {
    color: v.optional(tagColorValidator),
    icon: v.optional(v.string()),
    id: v.id("organizationStatuses"),
    name: v.optional(v.string()),
    semanticStatus: v.optional(feedbackStatus),
  },
  handler: async (ctx, args) => {
    const status = await requireStatus(ctx, args.id);
    await requireOrgAdmin(ctx, status.organizationId, "update statuses");

    const { id, name, semanticStatus, ...updates } = args;
    await ctx.db.patch(id, {
      ...updates,
      ...(name === undefined ? {} : { name: requireStatusName(name) }),
      ...(semanticStatus === undefined ? {} : { semanticStatus }),
      updatedAt: Date.now(),
    });
    if (
      semanticStatus !== undefined &&
      semanticStatus !== status.semanticStatus
    ) {
      await movePhaseOfRequests(ctx, { semanticStatus, statusId: id });
    }
    return id;
  },
  returns: v.id("organizationStatuses"),
});

/** Stages keep to their phase: the phases always follow each other in order. */
export const reorder = mutation({
  args: {
    orderedIds: v.array(v.id("organizationStatuses")),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "reorder statuses");
    const stages = new Map(
      (await stagesOf(ctx, args.organizationId)).map((stage) => [
        stage._id,
        stage,
      ])
    );
    const ordered = [...new Set(args.orderedIds)].flatMap((id, order) => {
      const stage = stages.get(id);
      return stage ? [{ ...stage, order }] : [];
    });
    if (
      ordered.length !== stages.size ||
      args.orderedIds.length !== stages.size
    ) {
      throw new ConvexError("The stages changed. Reload and try again.");
    }
    const byPhase = sortColumnsByLifecycle([...ordered]);
    if (byPhase.some((stage, index) => stage._id !== ordered[index]?._id)) {
      throw new ConvexError(
        "A stage stays with the others of its phase. Change its phase to move it further."
      );
    }
    const updatedAt = Date.now();
    for (const { _id, order } of ordered) {
      if (stages.get(_id)?.order !== order) {
        await ctx.db.patch(_id, { order, updatedAt });
      }
    }
    return null;
  },
  returns: v.null(),
});

/** The requests of the removed stage move to `moveToStatusId`, so one stage always remains. */
export const remove = mutation({
  args: {
    id: v.id("organizationStatuses"),
    moveToStatusId: v.id("organizationStatuses"),
  },
  handler: async (ctx, args) => {
    const status = await requireStatus(ctx, args.id);
    const { user } = await requireOrgAdmin(
      ctx,
      status.organizationId,
      "delete statuses"
    );
    if (args.moveToStatusId === args.id) {
      throw new Error("Move feedback to a different status before deleting");
    }
    const target = await ctx.db.get(args.moveToStatusId);
    if (target?.organizationId !== status.organizationId) {
      throw new Error("Statuses must be from the same organization");
    }

    await handOverRequests(ctx, {
      actorId: user._id,
      fromStatusId: args.id,
      toStatusId: args.moveToStatusId,
    });
    await repointScheduledReleases(ctx, {
      from: status,
      toId: args.moveToStatusId,
    });
    await ctx.db.delete(args.id);
    return true;
  },
  returns: v.boolean(),
});
