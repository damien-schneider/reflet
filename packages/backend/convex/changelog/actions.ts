import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import { mutation } from "../_generated/server";
import { requireOrgAdmin } from "../shared/access";
import { feedbackStatus } from "../shared/validators";
import { requireOwnStage } from "./announcements/choice";
import {
  deleteRelease,
  publishRelease,
  unpublishRelease,
} from "./release_lifecycle";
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
    const release = await ctx.db.get(args.id);
    if (!release) {
      throw new Error("Release not found");
    }
    const { user } = await requireOrgAdmin(
      ctx,
      release.organizationId,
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
    const release = await ctx.db.get(args.id);
    if (!release) {
      throw new ConvexError("Release not found");
    }
    await requireOrgAdmin(ctx, release.organizationId, "publish releases");
    if (!release.publishedAt) {
      throw new ConvexError("Release is not published");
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
    const release = await ctx.db.get(args.id);
    if (!release) {
      throw new Error("Release not found");
    }
    await requireOrgAdmin(ctx, release.organizationId, "unpublish releases");

    await unpublishRelease(ctx, release);

    return args.id;
  },
  returns: v.id("releases"),
});

export const remove = mutation({
  args: { id: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.id);
    if (!release) {
      throw new Error("Release not found");
    }
    await requireOrgAdmin(ctx, release.organizationId, "delete releases");

    await deleteRelease(ctx, release);

    return true;
  },
  returns: v.boolean(),
});

export const pushToGithub = mutation({
  args: { releaseId: v.id("releases") },
  handler: async (ctx, args) => {
    const release = await ctx.db.get(args.releaseId);
    if (!release) {
      throw new Error("Release not found");
    }
    await requireOrgAdmin(
      ctx,
      release.organizationId,
      "push releases to GitHub"
    );

    if (release.githubPushStatus === "pending") {
      throw new Error("A push to GitHub is already in progress");
    }
    if (release.syncedFromGithub) {
      throw new Error("Releases imported from GitHub are edited on GitHub");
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
    await requireOrgAdmin(ctx, args.organizationId, "trigger sync");

    const connection = await ctx.db
      .query("githubConnections")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .first();

    if (!connection) {
      throw new Error("No GitHub connection found");
    }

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
