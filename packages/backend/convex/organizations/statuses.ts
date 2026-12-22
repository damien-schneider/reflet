import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { tagColorValidator } from "../feedback/tag_colors";
import { isOrgMemberViewer, requireOrgMember } from "../shared/access";
import { feedbackStatus } from "../shared/validators";
import {
  DEFAULT_STATUSES,
  MAX_STAGES,
  sortColumnsByLifecycle,
} from "./status_definitions";

const stageView = v.object({
  _creationTime: v.number(),
  _id: v.id("organizationStatuses"),
  color: tagColorValidator,
  createdAt: v.number(),
  icon: v.optional(v.string()),
  name: v.string(),
  order: v.number(),
  organizationId: v.id("organizations"),
  semanticStatus: feedbackStatus,
  updatedAt: v.number(),
});

const stagesInOrder = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"organizationStatuses">[]> =>
  sortColumnsByLifecycle(
    await ctx.db
      .query("organizationStatuses")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", organizationId)
      )
      .take(MAX_STAGES)
  );

export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return [];
    }
    if (!(org.isPublic || (await isOrgMemberViewer(ctx, org._id)))) {
      return [];
    }
    return await stagesInOrder(ctx, org._id);
  },
  returns: v.array(stageView),
});

export const ensureDefaults = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await stagesInOrder(ctx, args.organizationId);
    if (existing.length > 0) {
      return existing;
    }
    const now = Date.now();
    for (const status of DEFAULT_STATUSES) {
      await ctx.db.insert("organizationStatuses", {
        ...status,
        createdAt: now,
        organizationId: args.organizationId,
        updatedAt: now,
      });
    }
    return await stagesInOrder(ctx, args.organizationId);
  },
  returns: v.array(stageView),
});
