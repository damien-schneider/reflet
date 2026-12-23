import { v } from "convex/values";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

/**
 * Brings the data of an existing deployment up to the current schema. Each
 * backfill works in batches and leaves finished rows alone, so running this
 * twice is safe:
 *
 *   bunx convex run after_deploy:run --prod
 *
 * Remove a backfill, and its file, once production has run it.
 */
export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ctx.scheduler.runAfter(
      0,
      internal.support.inbox.backfill.fillConversationFields,
      {}
    );
    await ctx.scheduler.runAfter(
      0,
      internal.changelog.releases.sent_count_backfill.backfillSentCount,
      {}
    );
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.backfill.contact_emails.run,
      {}
    );
    await ctx.scheduler.runAfter(
      0,
      internal.feedback.backfill.request_counters.run,
      {}
    );
    await ctx.scheduler.runAfter(
      0,
      internal.domains.backfill.pending_since.run,
      {}
    );
    await ctx.scheduler.runAfter(
      0,
      internal.organizations.stages.default_names_backfill.run,
      {}
    );
    return null;
  },
  returns: v.null(),
});
