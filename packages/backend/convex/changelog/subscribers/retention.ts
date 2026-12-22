import { v } from "convex/values";
import { internal } from "../../_generated/api";
import { internalMutation } from "../../_generated/server";

const UNDO_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const PURGE_BATCH_SIZE = 200;

/** Forgets the addresses that unsubscribed, once undoing it is no longer offered. */
export const purgeUnsubscribed = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db
      .query("changelogSubscribers")
      .withIndex("by_unsubscribed", (q) =>
        q
          .gt("unsubscribedAt", 0)
          .lt("unsubscribedAt", Date.now() - UNDO_WINDOW_MS)
      )
      .take(PURGE_BATCH_SIZE);
    for (const subscriber of expired) {
      await ctx.db.delete(subscriber._id);
    }
    if (expired.length === PURGE_BATCH_SIZE) {
      await ctx.scheduler.runAfter(
        0,
        internal.changelog.subscribers.retention.purgeUnsubscribed,
        {}
      );
    }
    return null;
  },
  returns: v.null(),
});
