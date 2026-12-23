import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internalMutation, mutation } from "../_generated/server";
import { SYSTEM_ACTOR_ID } from "../shared/actors";
import { feedbackStatus } from "../shared/validators";
import { requireOwnStage } from "./announcements/choice";
import { publishRelease } from "./release_lifecycle";
import { requireReleaseAdmin } from "./releases/access";
import { announcementValidator } from "./tableFields";

const MISSED_RELEASES_PER_RUN = 50;

/**
 * Admins. `announcement` is applied when the release goes out, not now. Without
 * it only the day changes: what was chosen before stays.
 */
export const schedulePublish = mutation({
  args: {
    announcement: v.optional(announcementValidator),
    feedbackStatus: v.optional(feedbackStatus),
    id: v.id("releases"),
    scheduledPublishAt: v.number(),
  },
  handler: async (ctx, args) => {
    if (args.scheduledPublishAt < Date.now()) {
      throw new ConvexError("Choose a time that is still to come.");
    }
    const { release, user } = await requireReleaseAdmin(
      ctx,
      args.id,
      "schedule releases"
    );
    if (release.publishedAt) {
      throw new ConvexError("This release is online already.");
    }
    await requireOwnStage(ctx, release, args.announcement);

    if (release.scheduledJobId) {
      await ctx.scheduler.cancel(release.scheduledJobId);
    }
    const scheduledJobId = await ctx.scheduler.runAt(
      args.scheduledPublishAt,
      internal.changelog.scheduling.executeScheduledPublish,
      { releaseId: args.id }
    );
    await ctx.db.patch(args.id, {
      ...(args.announcement
        ? {
            announcement: args.announcement,
            scheduledFeedbackStatus: args.feedbackStatus,
          }
        : {
            scheduledFeedbackStatus:
              args.feedbackStatus ?? release.scheduledFeedbackStatus,
          }),
      scheduledBy: user._id,
      scheduledJobId,
      scheduledPublishAt: args.scheduledPublishAt,
      updatedAt: Date.now(),
    });
    return args.id;
  },
  returns: v.id("releases"),
});

/** Admins. Who will hear about a release that is not online yet. */
export const chooseAnnouncement = mutation({
  args: { announcement: announcementValidator, id: v.id("releases") },
  handler: async (ctx, args) => {
    const { release } = await requireReleaseAdmin(
      ctx,
      args.id,
      "choose who hears about releases"
    );
    if (release.publishedAt) {
      throw new ConvexError("This release is online already.");
    }
    await requireOwnStage(ctx, release, args.announcement);
    await ctx.db.patch(release._id, {
      announcement: args.announcement,
      scheduledFeedbackStatus: undefined,
      updatedAt: Date.now(),
    });
    return null;
  },
  returns: v.null(),
});

export const cancelScheduledPublish = mutation({
  args: { id: v.id("releases") },
  handler: async (ctx, args) => {
    const { release } = await requireReleaseAdmin(
      ctx,
      args.id,
      "cancel scheduled releases"
    );
    if (!release.scheduledPublishAt) {
      throw new ConvexError("This release isn’t scheduled anymore.");
    }

    if (release.scheduledJobId) {
      await ctx.scheduler.cancel(release.scheduledJobId);
    }
    await ctx.db.patch(args.id, {
      scheduledBy: undefined,
      scheduledFeedbackStatus: undefined,
      scheduledJobId: undefined,
      scheduledPublishAt: undefined,
      updatedAt: Date.now(),
    });
    return args.id;
  },
  returns: v.id("releases"),
});

const publishScheduled = async (
  ctx: MutationCtx,
  release: Doc<"releases">
): Promise<void> => {
  await publishRelease(ctx, release, {
    actorId: release.scheduledBy ?? SYSTEM_ACTOR_ID,
    announce: true,
    feedbackStatus: release.scheduledFeedbackStatus,
    publishedAt: Date.now(),
  });
};

export const executeScheduledPublish = internalMutation({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (release?.scheduledPublishAt && !release.publishedAt) {
      await publishScheduled(ctx, release);
    }
    return null;
  },
  returns: v.null(),
});

/** Catches releases whose job was lost. Runs often, so what is left waits a run. */
export const checkMissedScheduledReleases = internalMutation({
  args: {},
  handler: async (ctx) => {
    const dueReleases = await ctx.db
      .query("releases")
      .withIndex("by_scheduled", (q) =>
        q.gte("scheduledPublishAt", 0).lte("scheduledPublishAt", Date.now())
      )
      .filter((q) => q.eq(q.field("publishedAt"), undefined))
      .take(MISSED_RELEASES_PER_RUN);
    for (const release of dueReleases) {
      await publishScheduled(ctx, release);
    }
    return null;
  },
  returns: v.null(),
});
