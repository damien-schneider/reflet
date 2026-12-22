import { ConvexError, v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireOrgMember } from "../shared/access";
import { MAX_DECISION_LENGTH } from "../shared/constants";

/**
 * What the team decided and why. Only the team ever sees it. An empty text
 * clears it.
 */
export const save = mutation({
  args: { decision: v.string(), feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback || feedback.deletedAt) {
      throw new ConvexError("Feedback not found");
    }
    const { user } = await requireOrgMember(ctx, feedback.organizationId);
    const decision = args.decision.trim();
    if (decision.length > MAX_DECISION_LENGTH) {
      throw new ConvexError("Keep the decision under 2,000 characters");
    }
    if (decision === (feedback.decision ?? "")) {
      return null;
    }
    const now = Date.now();
    await ctx.db.patch(feedback._id, {
      decision: decision || undefined,
      decisionUpdatedAt: decision ? now : undefined,
      decisionUpdatedBy: decision ? user._id : undefined,
      updatedAt: now,
    });
    await ctx.db.insert("activityLogs", {
      action: "decision_changed",
      authorId: user._id,
      createdAt: now,
      feedbackId: feedback._id,
      organizationId: feedback.organizationId,
    });
    return null;
  },
  returns: v.null(),
});
