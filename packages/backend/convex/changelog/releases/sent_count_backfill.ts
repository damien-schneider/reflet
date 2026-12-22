import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { internalMutation } from "../../_generated/server";

const RELEASES_PER_BATCH = 10;
const MAX_EMAILS_PER_RELEASE = 1000;

const loggedEmailCount = async (
  ctx: QueryCtx,
  releaseId: Id<"releases">
): Promise<number> => {
  const emails = await ctx.db
    .query("emailSendLog")
    .withIndex("by_release", (q) => q.eq("releaseId", releaseId))
    .take(MAX_EMAILS_PER_RELEASE);
  return emails.length;
};

/**
 * Run once by hand after the deploy that adds `sentCount`; running it again
 * changes nothing. Counts at most 1,000 emails per release.
 */
export const backfillSentCount = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const page = await ctx.db.query("releases").paginate({
      cursor: args.cursor ?? null,
      numItems: RELEASES_PER_BATCH,
    });
    for (const release of page.page) {
      if (release.notifiedAt && release.sentCount === undefined) {
        await ctx.db.patch(release._id, {
          sentCount: await loggedEmailCount(ctx, release._id),
        });
      }
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.changelog.releases.sent_count_backfill.backfillSentCount,
        { cursor: page.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
