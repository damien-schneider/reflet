import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import { mutation } from "../_generated/server";
import { requireGithubConnection } from "../integrations/github/find_connection";
import { requireOrgAdmin } from "../shared/access";
import { feedbackStatus } from "../shared/validators";
import { requireOwnStage } from "./announcements/choice";
import {
  deleteRelease,
  publishRelease,
  unpublishRelease,
} from "./release_lifecycle";
import { requireReleaseAdmin } from "./releases/access";
import { announcementValidator } from "./tableFields";

/**
 * Admins. The page is online at once; `announcement` is carried out a minute
 * later, and `undoPublish` stops it until then.
 */
export const publish = mutation({
  args: {
    announcement: v.optional(announcementValidator),
    feedbackStatus: v.optional(feedbackStatus),
    id: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const { release, user } = await requireReleaseAdmin(
      ctx,
      args.id,
      "publish releases"
    );
    await requireOwnStage(ctx, release, args.announcement);

    await publishRelease(ctx, release, {
      actorId: user._id,
      announce: true,
      announcement: args.announcement,
      feedbackStatus: args.feedbackStatus,
      publishedAt: Date.now(),
    });

    return args.id;
  },
  returns: v.id("releases"),
});

/**
 * Admins. Takes back a publish before anybody heard about it: the release is a
 * draft again and its requests are back in the stage they came from.
 */
export const undoPublish = mutation({
  args: { id: v.id("releases") },
  handler: async (ctx, args) => {
    const { release } = await requireReleaseAdmin(
      ctx,
      args.id,
      "publish releases"
    );
    if (!release.publishedAt) {
      throw new ConvexError("This release is a draft already.");
    }
    if (!(await unpublishRelease(ctx, release))) {
      throw new ConvexError(
        "The emails have already left. You can still unpublish the release."
      );
    }
    return null;
  },
  returns: v.null(),
});

export const unpublish = mutation({
  args: { id: v.id("releases") },
  handler: async (ctx, args) => {
    const { release } = await requireReleaseAdmin(
      ctx,
      args.id,
      "unpublish releases"
    );

    await unpublishRelease(ctx, release);

    return args.id;
  },
  returns: v.id("releases"),
});

export const remove = mutation({
  args: { id: v.id("releases") },
  handler: async (ctx, args) => {
    const { release } = await requireReleaseAdmin(
      ctx,
      args.id,
      "delete releases"
    );

    await deleteRelease(ctx, release);

    return true;
  },
  returns: v.boolean(),
});

export const pushToGithub = mutation({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const { release } = await requireReleaseAdmin(
      ctx,
      args.releaseId,
      "send releases to GitHub"
    );

    if (release.githubPushStatus === "pending") {
      throw new ConvexError("This release is on its way to GitHub already.");
    }
    if (release.syncedFromGithub) {
      throw new ConvexError("This release came from GitHub, so edit it there.");
    }

    if (release.githubPushStatus === "failed") {
      await ctx.db.patch(args.releaseId, {
        githubPushError: undefined,
        githubPushErrorType: undefined,
        githubPushStatus: undefined,
        updatedAt: Date.now(),
      });
    }

    await ctx.scheduler.runAfter(
      0,
      internal.integrations.github.node_actions.pushReleaseToGithub,
      { manual: true, releaseId: args.releaseId }
    );

    return { scheduled: true };
  },
  returns: v.object({ scheduled: v.boolean() }),
});

export const triggerGithubSync = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    await requireOrgAdmin(
      ctx,
      args.organizationId,
      "sync releases with GitHub"
    );

    await requireGithubConnection(ctx, args.organizationId);

    await ctx.scheduler.runAfter(
      0,
      internal.integrations.github.sync.syncAllReleases,
      {
        organizationId: args.organizationId,
      }
    );

    return { scheduled: true };
  },
  returns: v.object({ scheduled: v.boolean() }),
});
