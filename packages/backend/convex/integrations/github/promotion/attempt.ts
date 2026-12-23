import { v } from "convex/values";
import { internalMutation } from "../../../_generated/server";
import { apiError } from "../../../shared/api_errors";

/** A run that died halfway stops blocking the next one after this long. */
const RUN_LASTS_MS = 2 * 60 * 1000;

export const issueRef = v.object({
  htmlUrl: v.string(),
  issueNumber: v.number(),
});

/**
 * Lets one run at a time create the issue of a request. `lookSince` is set when
 * an earlier run never got to store its link: GitHub may hold an issue already.
 */
export const begin = internalMutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (!feedback) {
      throw apiError("not_found", "Feedback not found");
    }
    const { githubHtmlUrl, githubIssueNumber, githubPromotion } = feedback;
    if (githubHtmlUrl && githubIssueNumber !== undefined) {
      return {
        linked: { htmlUrl: githubHtmlUrl, issueNumber: githubIssueNumber },
      };
    }
    const now = Date.now();
    const runningSince = githubPromotion?.runningSince;
    if (runningSince !== undefined && now - runningSince < RUN_LASTS_MS) {
      throw apiError(
        "conflict",
        "Reflet is already creating this GitHub issue. Try again in a minute."
      );
    }
    await ctx.db.patch(feedback._id, {
      githubPromotion: {
        runningSince: now,
        triedSince: githubPromotion?.triedSince ?? now,
      },
    });
    return { lookSince: githubPromotion?.triedSince };
  },
  returns: v.union(
    v.object({ linked: issueRef }),
    v.object({ lookSince: v.optional(v.number()) })
  ),
});

/** The run failed. The next one may start at once, and looks on GitHub first. */
export const giveUp = internalMutation({
  args: { feedbackId: v.id("feedback") },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (feedback?.githubPromotion) {
      const { triedSince } = feedback.githubPromotion;
      await ctx.db.patch(feedback._id, { githubPromotion: { triedSince } });
    }
    return null;
  },
  returns: v.null(),
});
