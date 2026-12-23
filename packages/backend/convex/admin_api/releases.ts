import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery } from "../_generated/server";
import {
  assertVersionAvailable,
  deleteRelease as deleteReleaseCascade,
  publishRelease as publishReleaseNow,
  unpublishRelease as unpublishReleaseNow,
} from "../changelog/release_lifecycle";
import { requireLinkable } from "../roadmap/linkable";
import { API_ACTOR_ID } from "../shared/actors";
import { apiError } from "../shared/api_errors";
import { MAX_CHANGELOG_VERSION_LENGTH } from "../shared/constants";
import { feedbackStatus, validateInputLength } from "../shared/validators";
import { linkedRequest } from "./linked_request";
import { requireOwned } from "./owned_record";

const releaseListStatus = v.union(
  v.literal("draft"),
  v.literal("published"),
  v.literal("all")
);

export const RELEASE_LIST_STATUSES = releaseListStatus.members.map(
  (member) => member.value
);

export const listReleases = internalQuery({
  args: {
    limit: v.optional(v.number()),
    offset: v.optional(v.number()),
    organizationId: v.id("organizations"),
    status: v.optional(releaseListStatus),
  },
  handler: async (ctx, args) => {
    let releases = await ctx.db
      .query("releases")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    // Filter by status
    const status = args.status ?? "all";
    if (status === "published") {
      releases = releases.filter((r) => r.publishedAt !== undefined);
    } else if (status === "draft") {
      releases = releases.filter((r) => r.publishedAt === undefined);
    }

    // Sort by newest first
    releases.sort((a, b) => b.createdAt - a.createdAt);

    const total = releases.length;
    const offset = args.offset ?? 0;
    const limit = Math.min(args.limit ?? 50, 100);
    releases = releases.slice(offset, offset + limit);

    const items = await Promise.all(
      releases.map(async (r) => {
        const feedbackLinks = await ctx.db
          .query("releaseFeedback")
          .withIndex("by_release", (q) => q.eq("releaseId", r._id))
          .collect();
        return {
          createdAt: r.createdAt,
          description: r.description,
          feedbackCount: feedbackLinks.length,
          id: r._id,
          publishedAt: r.publishedAt,
          title: r.title,
          updatedAt: r.updatedAt,
          version: r.version,
        };
      })
    );

    return { hasMore: offset + limit < total, items, total };
  },
  returns: v.object({
    hasMore: v.boolean(),
    items: v.array(
      v.object({
        createdAt: v.number(),
        description: v.optional(v.string()),
        feedbackCount: v.number(),
        id: v.id("releases"),
        publishedAt: v.optional(v.number()),
        title: v.string(),
        updatedAt: v.number(),
        version: v.optional(v.string()),
      })
    ),
    total: v.number(),
  }),
});

export const getRelease = internalQuery({
  args: {
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });

    const feedbackLinks = await ctx.db
      .query("releaseFeedback")
      .withIndex("by_release", (q) => q.eq("releaseId", args.releaseId))
      .collect();

    const linkedFeedback = await Promise.all(
      feedbackLinks.map(async (link) => {
        const f = await ctx.db.get(link.feedbackId);
        if (!f) {
          return null;
        }
        return {
          id: f._id,
          status: f.status,
          title: f.title,
          voteCount: f.voteCount,
        };
      })
    );

    return {
      createdAt: release.createdAt,
      description: release.description,
      id: release._id,
      linkedFeedback: linkedFeedback.filter((item) => item !== null),
      publishedAt: release.publishedAt,
      title: release.title,
      updatedAt: release.updatedAt,
      version: release.version,
    };
  },
  returns: v.object({
    createdAt: v.number(),
    description: v.optional(v.string()),
    id: v.id("releases"),
    linkedFeedback: v.array(linkedRequest),
    publishedAt: v.optional(v.number()),
    title: v.string(),
    updatedAt: v.number(),
    version: v.optional(v.string()),
  }),
});

export const createRelease = internalMutation({
  args: {
    description: v.optional(v.string()),
    organizationId: v.id("organizations"),
    title: v.string(),
    version: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    validateInputLength(args.version, MAX_CHANGELOG_VERSION_LENGTH, "Version");
    await assertVersionAvailable(ctx, args.organizationId, {
      version: args.version,
    });

    const now = Date.now();
    const id = await ctx.db.insert("releases", {
      createdAt: now,
      description: args.description,
      organizationId: args.organizationId,
      title: args.title,
      updatedAt: now,
      version: args.version,
    });

    return { id };
  },
  returns: v.object({ id: v.id("releases") }),
});

export const updateRelease = internalMutation({
  args: {
    description: v.optional(v.string()),
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
    title: v.optional(v.string()),
    version: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });

    validateInputLength(args.version, MAX_CHANGELOG_VERSION_LENGTH, "Version");
    await assertVersionAvailable(ctx, args.organizationId, {
      current: release.version,
      version: args.version,
    });

    const { organizationId: _organizationId, releaseId, ...updates } = args;
    await ctx.db.patch(releaseId, { ...updates, updatedAt: Date.now() });
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

export const publishRelease = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });

    await publishReleaseNow(ctx, release, {
      actorId: API_ACTOR_ID,
      announce: true,
      publishedAt: Date.now(),
    });
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

export const unpublishRelease = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });

    await unpublishReleaseNow(ctx, release);
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

export const deleteRelease = internalMutation({
  args: {
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });

    await deleteReleaseCascade(ctx, release);
    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

export const linkReleaseFeedback = internalMutation({
  args: {
    action: v.union(v.literal("link"), v.literal("unlink")),
    feedbackId: v.id("feedback"),
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
  },
  handler: async (ctx, args) => {
    await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });

    const feedback = await requireOwned(ctx, "feedback", {
      id: args.feedbackId,
      organizationId: args.organizationId,
    });

    const existing = await ctx.db
      .query("releaseFeedback")
      .withIndex("by_release_feedback", (q) =>
        q.eq("releaseId", args.releaseId).eq("feedbackId", args.feedbackId)
      )
      .unique();

    if (args.action === "link") {
      requireLinkable(feedback);
      if (!existing) {
        await ctx.db.insert("releaseFeedback", {
          createdAt: Date.now(),
          feedbackId: args.feedbackId,
          releaseId: args.releaseId,
        });
      }
    } else if (existing) {
      await ctx.db.delete(existing._id);
    }

    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
});

export const scheduleRelease = internalMutation({
  args: {
    feedbackStatus: v.optional(feedbackStatus),
    organizationId: v.id("organizations"),
    releaseId: v.id("releases"),
    scheduledPublishAt: v.number(),
  },
  handler: async (ctx, args) => {
    const release = await requireOwned(ctx, "releases", {
      id: args.releaseId,
      organizationId: args.organizationId,
    });
    if (release.publishedAt) {
      throw apiError("conflict", "Release is already published");
    }
    if (args.scheduledPublishAt <= Date.now()) {
      throw new ConvexError("Scheduled time must be in the future");
    }

    // Cancel existing schedule if any
    if (release.scheduledJobId) {
      try {
        await ctx.scheduler.cancel(release.scheduledJobId);
      } catch {
        // Job may have already completed
      }
    }

    const jobId = await ctx.scheduler.runAt(
      args.scheduledPublishAt,
      internal.changelog.scheduling.executeScheduledPublish,
      { releaseId: args.releaseId }
    );

    await ctx.db.patch(args.releaseId, {
      announcement: undefined,
      scheduledFeedbackStatus: args.feedbackStatus,
      scheduledJobId: jobId,
      scheduledPublishAt: args.scheduledPublishAt,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
  returns: v.object({ success: v.boolean() }),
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

    if (release.scheduledJobId) {
      try {
        await ctx.scheduler.cancel(release.scheduledJobId);
      } catch {
        // Job may have already completed
      }
    }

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
