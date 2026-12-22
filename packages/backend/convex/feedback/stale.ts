import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "../_generated/server";
import { organizationTables } from "../organizations/tableFields";
import { requireOrgAdmin, requireOrgMember } from "../shared/access";
import { SYSTEM_ACTOR_ID } from "../shared/actors";
import { feedbackStatus } from "../shared/validators";
import { archiveFeedback } from "./archive_feedback";
import { changeFeedbackStatus } from "./status_change";
import { isFinishedStatus } from "./status_utils";

const MS_PER_DAY = 86_400_000;
const MAX_DAYS_INACTIVE = 3650;

const staleSettingsValidator = v.object({
  action: v.union(v.literal("archive"), v.literal("close")),
  daysInactive: v.number(),
  enabled: v.boolean(),
  excludeStatuses: v.optional(v.array(feedbackStatus)),
});

/** `settings` is absent until an admin saves the section once. */
export const getSettings = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const org = await ctx.db.get(args.organizationId);
    return { settings: org?.staleFeedbackSettings };
  },
  returns: v.object({
    settings:
      organizationTables.organizations.validator.fields.staleFeedbackSettings,
  }),
});

export const updateSettings = mutation({
  args: {
    organizationId: v.id("organizations"),
    settings: staleSettingsValidator,
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(
      ctx,
      args.organizationId,
      "change stale feedback settings"
    );
    const { daysInactive } = args.settings;
    if (
      !Number.isInteger(daysInactive) ||
      daysInactive < 1 ||
      daysInactive > MAX_DAYS_INACTIVE
    ) {
      throw new ConvexError(
        `Days inactive must be a whole number from 1 to ${MAX_DAYS_INACTIVE}`
      );
    }
    await ctx.db.patch(args.organizationId, {
      staleFeedbackSettings: args.settings,
    });
    return null;
  },
  returns: v.null(),
});

/**
 * Archive/close stale feedback items across all orgs with the setting enabled.
 * Called by a daily cron job.
 */
export const archiveStaleFeedback = internalMutation({
  handler: async (ctx) => {
    const now = Date.now();

    // Get all organizations (iterate through all)
    const orgs = await ctx.db.query("organizations").collect();

    let totalProcessed = 0;

    for (const org of orgs) {
      const settings = org.staleFeedbackSettings;
      if (!settings?.enabled) {
        continue;
      }

      const threshold = now - settings.daysInactive * MS_PER_DAY;
      const excludeStatuses = settings.excludeStatuses ?? [
        "planned",
        "in_progress",
      ];

      const feedbackItems = await ctx.db
        .query("feedback")
        .withIndex("by_organization", (q) => q.eq("organizationId", org._id))
        .collect();

      for (const item of feedbackItems) {
        if (item.deletedAt || item.isMerged || isFinishedStatus(item.status)) {
          continue;
        }

        if (excludeStatuses.includes(item.status)) {
          continue;
        }

        // Check last activity: use updatedAt as proxy for last activity
        if (item.updatedAt > threshold) {
          continue;
        }

        if (settings.action === "archive") {
          await archiveFeedback(ctx, item._id);
        } else {
          await changeFeedbackStatus(ctx, item, {
            actorId: SYSTEM_ACTOR_ID,
            source: "stale",
            status: "closed",
          });
        }

        totalProcessed++;
      }
    }

    return { processed: totalProcessed };
  },
});
