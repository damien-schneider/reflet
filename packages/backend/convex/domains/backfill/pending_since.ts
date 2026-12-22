import { v } from "convex/values";
import { internal } from "../../_generated/api";
import { internalMutation } from "../../_generated/server";

const WORKSPACES_PER_RUN = 100;

/**
 * Starts the week of claims made before they had a date. Safe to run again.
 * Start it with no arguments; it continues by itself until the end.
 */
export const run = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const page = await ctx.db.query("organizations").paginate({
      cursor: args.cursor ?? null,
      numItems: WORKSPACES_PER_RUN,
    });
    for (const organization of page.page) {
      const isUndated =
        organization.customDomain !== undefined &&
        organization.customDomainStatus !== "active" &&
        organization.customDomainPendingSince === undefined;
      if (isUndated) {
        await ctx.db.patch(organization._id, {
          customDomainPendingSince: Date.now(),
        });
      }
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.domains.backfill.pending_since.run,
        { cursor: page.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
