import { v } from "convex/values";
import { internal } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import { internalMutation } from "../../_generated/server";
import { STATUS_DEFINITIONS } from "../status_definitions";

const STAGES_PER_RUN = 200;

const FORMER_DEFAULT_NAMES: Partial<
  Record<Doc<"organizationStatuses">["semanticStatus"], string>
> = {
  in_progress: "In Progress",
  under_review: "Under Review",
};

/**
 * Gives stages that still carry a former default name the one new workspaces
 * get. A name somebody chose stays. Safe to run again. Start it with no
 * arguments; it continues by itself until the end.
 */
export const run = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const page = await ctx.db.query("organizationStatuses").paginate({
      cursor: args.cursor ?? null,
      numItems: STAGES_PER_RUN,
    });
    for (const { _id, name, semanticStatus } of page.page) {
      if (name === FORMER_DEFAULT_NAMES[semanticStatus]) {
        await ctx.db.patch(_id, {
          name: STATUS_DEFINITIONS[semanticStatus].name,
        });
      }
    }
    if (!page.isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.organizations.stages.default_names_backfill.run,
        { cursor: page.continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
