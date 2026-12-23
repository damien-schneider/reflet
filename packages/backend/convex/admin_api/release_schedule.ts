import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalMutation } from "../_generated/server";
import { countTold } from "../changelog/announcements/audience_count";
import { usualAnnouncement } from "../changelog/announcements/choice";
import { cancelPendingScheduledPublish } from "../changelog/release_lifecycle";
import type { Announcement } from "../changelog/tableFields";
import { apiError } from "../shared/api_errors";
import { feedbackStatus } from "../shared/validators";
import { requireOwned } from "./owned_record";

/** Who hears about the release on its day. */
const willTell = v.object({
  /** Addresses, each counted once. Zero when the plan sends no release emails. */
  emailCount: v.number(),
  emailSubscribers: v.boolean(),
  /** There are more people than were counted. */
  isPartial: v.boolean(),
  notifyVoters: v.boolean(),
  pushToGithub: v.boolean(),
});

/** What the caller leaves out stays as somebody chose it before. */
const announcementWith = async (
  ctx: QueryCtx,
  release: Doc<"releases">,
  said: Partial<Announcement>
): Promise<Announcement> => {
  const known = release.announcement ?? (await usualAnnouncement(ctx, release));
  return {
    emailSubscribers: said.emailSubscribers ?? known.emailSubscribers,
    moveRequestsTo: known.moveRequestsTo,
    notifyVoters: said.notifyVoters ?? known.notifyVoters,
    pushToGithub: said.pushToGithub ?? known.pushToGithub,
  };
};

export const scheduleRelease = internalMutation({
  args: {
    emailSubscribers: v.optional(v.boolean()),
    feedbackStatus: v.optional(feedbackStatus),
    notifyVoters: v.optional(v.boolean()),
    organizationId: v.id("organizations"),
    pushToGithub: v.optional(v.boolean()),
    releaseId: v.id("releases"),
    scheduledPublishAt: v.number(),
  },
  handler: async (ctx, args) => {
    const { scheduledPublishAt } = args;
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });
    if (release.publishedAt) {
      throw apiError("conflict", "Release is already published");
    }
    if (scheduledPublishAt <= Date.now()) {
      throw new ConvexError("Scheduled time must be in the future");
    }
    const announcement = await announcementWith(ctx, release, args);
    await cancelPendingScheduledPublish(ctx, release);
    const scheduledJobId = await ctx.scheduler.runAt(
      scheduledPublishAt,
      internal.changelog.scheduling.executeScheduledPublish,
      { releaseId: release._id }
    );
    await ctx.db.patch(release._id, {
      announcement,
      scheduledFeedbackStatus:
        args.feedbackStatus ?? release.scheduledFeedbackStatus,
      scheduledJobId,
      scheduledPublishAt,
      updatedAt: Date.now(),
    });

    return {
      scheduledPublishAt,
      success: true,
      willTell: {
        ...(await countTold(ctx, release, announcement)),
        emailSubscribers: announcement.emailSubscribers,
        notifyVoters: announcement.notifyVoters,
        pushToGithub: announcement.pushToGithub,
      },
    };
  },
  returns: v.object({
    scheduledPublishAt: v.number(),
    success: v.boolean(),
    willTell,
  }),
});

export const cancelScheduledRelease = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });
    if (!release.scheduledPublishAt) {
      throw apiError("conflict", "Release is not scheduled");
    }

    await cancelPendingScheduledPublish(ctx, release);
    await ctx.db.patch(args.releaseId, {
      scheduledBy: undefined,
      scheduledFeedbackStatus: undefined,
      scheduledJobId: undefined,
      scheduledPublishAt: undefined,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});
