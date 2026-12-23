import { ConvexError, v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { mutation } from "../_generated/server";
import { storedDay } from "../shared/calendar_day";
import { getOrgMembership } from "../shared/membership";
import { requireRequestAdmin } from "./access/request";

export const assign = mutation({
  args: {
    assigneeId: v.optional(v.string()), // User ID or null/undefined to unassign
    feedbackId: v.id("feedback"),
  },
  handler: async (ctx, args) => {
    const { feedback } = await requireRequestAdmin(
      ctx,
      args.feedbackId,
      "assign requests"
    );
    if (
      args.assigneeId &&
      !(await getOrgMembership(ctx, feedback.organizationId, args.assigneeId))
    ) {
      throw new ConvexError(
        "This person isn’t in the workspace anymore. Choose somebody else."
      );
    }

    await ctx.db.patch(args.feedbackId, {
      assigneeId: args.assigneeId,
      updatedAt: Date.now(),
    });

    return args.feedbackId;
  },
  returns: v.id("feedback"),
});

export const updateAnalysis = mutation({
  args: {
    clearComplexity: v.optional(v.boolean()),
    clearDeadline: v.optional(v.boolean()),
    clearPriority: v.optional(v.boolean()),
    clearTimeEstimate: v.optional(v.boolean()),
    complexity: v.optional(
      v.union(
        v.literal("trivial"),
        v.literal("simple"),
        v.literal("moderate"),
        v.literal("complex"),
        v.literal("very_complex")
      )
    ),
    deadline: v.optional(v.number()),
    feedbackId: v.id("feedback"),
    needsClarification: v.optional(v.boolean()),
    priority: v.optional(
      v.union(
        v.literal("critical"),
        v.literal("high"),
        v.literal("medium"),
        v.literal("low"),
        v.literal("none")
      )
    ),
    resetClarification: v.optional(v.boolean()),
    resetComplexity: v.optional(v.boolean()),
    resetPriority: v.optional(v.boolean()),
    resetTimeEstimate: v.optional(v.boolean()),
    timeEstimate: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRequestAdmin(ctx, args.feedbackId, "change these values");

    const updates: Partial<Doc<"feedback">> = { updatedAt: Date.now() };
    if (args.resetPriority) {
      updates.priority = undefined;
    } else if (args.clearPriority) {
      updates.priority = null;
    } else if (args.priority !== undefined) {
      updates.priority = args.priority;
    }
    if (args.resetComplexity) {
      updates.complexity = undefined;
    } else if (args.clearComplexity) {
      updates.complexity = null;
    } else if (args.complexity !== undefined) {
      updates.complexity = args.complexity;
    }
    if (args.clearDeadline) {
      updates.deadline = undefined;
    } else if (args.deadline !== undefined) {
      updates.deadline = storedDay(args.deadline);
    }
    if (args.resetTimeEstimate) {
      updates.timeEstimate = undefined;
    } else if (args.clearTimeEstimate) {
      updates.timeEstimate = null;
    } else if (args.timeEstimate !== undefined) {
      updates.timeEstimate = args.timeEstimate;
    }

    if (args.resetClarification) {
      updates.needsClarification = undefined;
    } else if (args.needsClarification !== undefined) {
      updates.needsClarification = args.needsClarification;
    }
    await ctx.db.patch(args.feedbackId, updates);

    return args.feedbackId;
  },
  returns: v.id("feedback"),
});
