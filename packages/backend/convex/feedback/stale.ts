import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation, mutation, query } from "../_generated/server";
import { organizationTables } from "../organizations/tableFields";
import { requireOrgAdmin, requireOrgMember } from "../shared/access";
import { SYSTEM_ACTOR_ID } from "../shared/actors";
import type { FeedbackStatusValue } from "../shared/validators";
import { feedbackStatus } from "../shared/validators";
import { archiveFeedback } from "./archive_feedback";
import { changeFeedbackStatus } from "./status_change";
import { isFinishedStatus } from "./status_utils";

const MS_PER_DAY = 86_400_000;
const MAX_DAYS_INACTIVE = 3650;
const ORGANIZATIONS_PER_RUN = 100;
const REQUESTS_PER_RUN = 50;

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

type StaleSettings = Infer<typeof staleSettingsValidator>;

const NEVER_STALE_UNLESS_CHOSEN = ["planned", "in_progress"] as const;

/** The statuses a workspace tidies up. None while the setting is off. */
const tidiedStatuses = (
  settings: StaleSettings | undefined
): FeedbackStatusValue[] => {
  if (!settings?.enabled) {
    return [];
  }
  const kept = new Set<FeedbackStatusValue>(
    settings.excludeStatuses ?? NEVER_STALE_UNLESS_CHOSEN
  );
  return feedbackStatus.members
    .map(({ value }) => value)
    .filter((status) => !(isFinishedStatus(status) || kept.has(status)));
};

const tidyUp = async (
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  action: StaleSettings["action"]
): Promise<void> => {
  if (action === "archive") {
    await archiveFeedback(ctx, feedback._id);
    return;
  }
  await changeFeedbackStatus(ctx, feedback, {
    actorId: SYSTEM_ACTOR_ID,
    source: "stale",
    status: "closed",
  });
};

/**
 * Daily. Goes through the workspaces a page at a time, and gives each status
 * that is tidied up its own run.
 */
export const archiveStaleFeedback = internalMutation({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const { continueCursor, isDone, page } = await ctx.db
      .query("organizations")
      .paginate({
        cursor: args.cursor ?? null,
        numItems: ORGANIZATIONS_PER_RUN,
      });
    for (const { _id, staleFeedbackSettings } of page) {
      for (const status of tidiedStatuses(staleFeedbackSettings)) {
        await ctx.scheduler.runAfter(
          0,
          internal.feedback.stale.archiveStaleWithStatus,
          {
            cursor: null,
            organizationId: _id,
            status,
            untouchedSince:
              Date.now() -
              (staleFeedbackSettings?.daysInactive ?? 0) * MS_PER_DAY,
          }
        );
      }
    }
    if (!isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.feedback.stale.archiveStaleFeedback,
        { cursor: continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});

/** One batch of old requests. `updatedAt` stands for the last activity. */
export const archiveStaleWithStatus = internalMutation({
  args: {
    cursor: v.union(v.string(), v.null()),
    organizationId: v.id("organizations"),
    status: feedbackStatus,
    untouchedSince: v.number(),
  },
  handler: async (ctx, args) => {
    const { organizationId, status, untouchedSince } = args;
    const organization = await ctx.db.get(organizationId);
    const settings = organization?.staleFeedbackSettings;
    if (!(settings && tidiedStatuses(settings).includes(status))) {
      return null;
    }
    const { continueCursor, isDone, page } = await ctx.db
      .query("feedback")
      .withIndex("by_org_status_updated", (q) =>
        q
          .eq("organizationId", organizationId)
          .eq("status", status)
          .lte("updatedAt", untouchedSince)
      )
      .paginate({ cursor: args.cursor, numItems: REQUESTS_PER_RUN });
    for (const feedback of page) {
      if (!(feedback.deletedAt || feedback.isMerged)) {
        await tidyUp(ctx, feedback, settings.action);
      }
    }
    if (!isDone) {
      await ctx.scheduler.runAfter(
        0,
        internal.feedback.stale.archiveStaleWithStatus,
        { ...args, cursor: continueCursor }
      );
    }
    return null;
  },
  returns: v.null(),
});
