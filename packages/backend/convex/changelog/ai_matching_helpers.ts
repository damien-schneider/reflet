import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { newestRequests, stillLinkable } from "../roadmap/linkable";
import type { FeedbackStatusValue } from "../shared/validators";
import { releaseCommitValidator } from "./tableFields";

const MAX_FEEDBACK_ITEMS = 50;
const UNFINISHED: ReadonlySet<FeedbackStatusValue> = new Set([
  "open",
  "under_review",
  "planned",
  "in_progress",
]);

export const getReleaseOrganizationId = internalQuery({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) =>
    (await ctx.db.get(args.releaseId))?.organizationId ?? null,
  returns: v.union(v.id("organizations"), v.null()),
});

/** A release, and the newest open requests it may have been written for. */
export const getReleaseAndFeedback = internalQuery({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!release) {
      return null;
    }

    const requests = await newestRequests(ctx, release.organizationId);
    const feedbackItems = (
      await stillLinkable(
        ctx,
        requests.filter(({ status }) => UNFINISHED.has(status)),
        { limit: MAX_FEEDBACK_ITEMS, target: "release" }
      )
    ).map((f) => ({
      _id: f._id,
      description: f.description,
      title: f.title,
      voteCount: f.voteCount,
    }));

    const snapshot = await ctx.db
      .query("releaseCommits")
      .withIndex("by_release", (q) => q.eq("releaseId", args.releaseId))
      .first();

    return {
      commits: snapshot?.commits ?? [],
      feedbackItems,
      title: release.title,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      commits: v.array(releaseCommitValidator),
      feedbackItems: v.array(
        v.object({
          _id: v.id("feedback"),
          description: v.string(),
          title: v.string(),
          voteCount: v.number(),
        })
      ),
      title: v.string(),
    })
  ),
});
