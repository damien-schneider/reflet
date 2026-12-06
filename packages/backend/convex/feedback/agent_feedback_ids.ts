import { v } from "convex/values";
import { internalQuery } from "../_generated/server";

/**
 * Turns a feedback ID from an API request into a real ID of this organization,
 * or says why it can't: malformed, or not found (other organizations' feedback
 * counts as not found).
 */
export const resolveFeedbackId = internalQuery({
  args: {
    feedbackId: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("feedback", args.feedbackId);
    if (!id) {
      return "invalid" as const;
    }
    const feedback = await ctx.db.get(id);
    return feedback?.organizationId === args.organizationId
      ? id
      : ("not_found" as const);
  },
  returns: v.union(
    v.id("feedback"),
    v.literal("invalid"),
    v.literal("not_found")
  ),
});
