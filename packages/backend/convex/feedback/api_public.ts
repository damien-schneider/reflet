import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { internalQuery } from "../_generated/server";
import { getEffectiveBranding } from "../organizations/branding";
import { sortColumnsByLifecycle } from "../organizations/status_definitions";
import { organizationTables } from "../organizations/tableFields";
import {
  getWidgetConfig,
  widgetConfigValidator,
} from "../organizations/widget_config";
import { feedbackStatus } from "../shared/validators";
import { categoryVisibleToViewer } from "./categories/visibility";
import { teamIdsOf } from "./first_answer";
import { createPersonResolver } from "./people/person";
import { findSimilarIdeas } from "./portal_ideas";
import { isFeedbackPublishable } from "./property_values";
import { isFeedbackPubliclyVisible } from "./public_projection";
import { excerptOf } from "./rows/excerpt";
import { tagColorValidator } from "./tag_colors";
import { publicThread, publicThreadValidator } from "./thread/public_thread";

const DEFAULT_CHANGELOG_LIMIT = 20;
const MAX_CHANGELOG_LIMIT = 100;
/** Shared out over the stages. */
const MAX_ROADMAP_READ = 3000;
const WHITESPACE_REGEX = /\s+/g;

export const getOrganizationConfig = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return null;
    }

    const statuses = await ctx.db
      .query("organizationStatuses")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    sortColumnsByLifecycle(statuses);

    const tags = await ctx.db
      .query("tags")
      .withIndex("by_organization", (q) =>
        q.eq("organizationId", args.organizationId)
      )
      .collect();

    const publicTags = tags.filter((tag) =>
      categoryVisibleToViewer(tag, false)
    );

    const { hideBranding, primaryColor } = await getEffectiveBranding(ctx, org);

    return {
      feedbackSettings: org.feedbackSettings,
      hideBranding,
      id: org._id,
      isPublic: org.isPublic,
      logo: org.logo,
      name: org.name,
      primaryColor,
      slug: org.slug,
      statuses: statuses.map((s) => ({
        color: s.color,
        icon: s.icon,
        id: s._id,
        name: s.name,
        order: s.order,
        semanticStatus: s.semanticStatus,
      })),
      tags: publicTags.map((t) => ({
        color: t.color,
        description: t.description,
        id: t._id,
        name: t.name,
        slug: t.slug,
      })),
      widget: getWidgetConfig(org),
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      feedbackSettings:
        organizationTables.organizations.validator.fields.feedbackSettings,
      hideBranding: v.boolean(),
      id: v.id("organizations"),
      isPublic: v.boolean(),
      logo: v.optional(v.string()),
      name: v.string(),
      primaryColor: v.optional(v.string()),
      slug: v.string(),
      statuses: v.array(
        v.object({
          color: v.string(),
          icon: v.optional(v.string()),
          id: v.id("organizationStatuses"),
          name: v.string(),
          order: v.number(),
          semanticStatus: v.optional(feedbackStatus),
        })
      ),
      tags: v.array(
        v.object({
          color: v.string(),
          description: v.optional(v.string()),
          id: v.id("tags"),
          name: v.string(),
          slug: v.string(),
        })
      ),
      widget: widgetConfigValidator,
    })
  ),
});

export const listCommentsByOrganization = internalQuery({
  args: {
    feedbackId: v.id("feedback"),
    includePrivateContext: v.optional(v.boolean()),
    organizationId: v.id("organizations"),
    sortBy: v.optional(v.union(v.literal("newest"), v.literal("oldest"))),
  },
  handler: async (ctx, args) => {
    const feedback = await ctx.db.get(args.feedbackId);
    if (
      !feedback ||
      feedback.organizationId !== args.organizationId ||
      feedback.deletedAt ||
      !(args.includePrivateContext || isFeedbackPublishable(feedback))
    ) {
      return [];
    }

    const organization = await ctx.db.get(args.organizationId);
    if (!organization) {
      return [];
    }
    const includeEmails = args.includePrivateContext === true;
    const teamIds = await teamIdsOf(ctx, args.organizationId);
    return await publicThread(ctx, feedback, {
      includeEmails,
      organization,
      people: createPersonResolver(ctx, { isMember: includeEmails, teamIds }),
      sortBy: args.sortBy ?? "oldest",
      teamIds,
    });
  },
  returns: publicThreadValidator,
});

/** What a stage shows in public: its newest requests, as the team ordered them. */
async function laneItems(
  ctx: QueryCtx,
  organization: Doc<"organizations">,
  lane: { perLane: number; statusId: Id<"organizationStatuses"> }
) {
  const newest = await ctx.db
    .query("feedback")
    .withIndex("by_org_status_id", (q) =>
      q.eq("organizationStatusId", lane.statusId)
    )
    .order("desc")
    .take(lane.perLane);
  return newest
    .reverse()
    .filter((f) => isFeedbackPubliclyVisible(organization, f) && !f.isMerged)
    .sort((a, b) => (a.roadmapOrder ?? 0) - (b.roadmapOrder ?? 0))
    .map((f) => ({
      commentCount: f.commentCount,
      excerpt: excerptOf(f.description),
      id: f._id,
      status: f.status,
      title: f.title,
      voteCount: f.voteCount,
    }));
}

export const getRoadmapByOrganization = internalQuery({
  args: {
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const { organizationId } = args;

    const org = await ctx.db.get(organizationId);
    if (!org) {
      return null;
    }

    const orgStatuses = await ctx.db
      .query("organizationStatuses")
      .withIndex("by_org_order", (q) => q.eq("organizationId", organizationId))
      .collect();
    const perLane = Math.floor(
      MAX_ROADMAP_READ / Math.max(orgStatuses.length, 1)
    );
    const lanes = await Promise.all(
      sortColumnsByLifecycle(orgStatuses).map(async (status) => ({
        color: status.color,
        id: status._id,
        items: await laneItems(ctx, org, { perLane, statusId: status._id }),
        name: status.name,
        semanticStatus: status.semanticStatus,
        slug: status.name.toLowerCase().replace(WHITESPACE_REGEX, "-"),
      }))
    );

    return { lanes };
  },
  returns: v.union(
    v.null(),
    v.object({
      lanes: v.array(
        v.object({
          color: tagColorValidator,
          id: v.id("organizationStatuses"),
          items: v.array(
            v.object({
              commentCount: v.number(),
              excerpt: v.string(),
              id: v.id("feedback"),
              status: feedbackStatus,
              title: v.string(),
              voteCount: v.number(),
            })
          ),
          name: v.string(),
          semanticStatus: feedbackStatus,
          slug: v.string(),
        })
      ),
    })
  ),
});

export const getChangelogByOrganization = internalQuery({
  args: {
    limit: v.optional(v.number()),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    const { organizationId } = args;
    const limit = Math.min(
      Math.max(args.limit ?? DEFAULT_CHANGELOG_LIMIT, 1),
      MAX_CHANGELOG_LIMIT
    );

    const org = await ctx.db.get(organizationId);
    if (!org) {
      return [];
    }

    const releases = await ctx.db
      .query("releases")
      .withIndex("by_published", (q) =>
        q.eq("organizationId", organizationId).gt("publishedAt", 0)
      )
      .order("desc")
      .take(limit);

    return await Promise.all(
      releases.map(async (release) => {
        const releaseFeedback = await ctx.db
          .query("releaseFeedback")
          .withIndex("by_release", (q) => q.eq("releaseId", release._id))
          .collect();

        const feedbackItems = await Promise.all(
          releaseFeedback.map(async (rf) => {
            const feedback = await ctx.db.get(rf.feedbackId);
            return feedback && isFeedbackPubliclyVisible(org, feedback)
              ? {
                  id: feedback._id,
                  status: feedback.status,
                  title: feedback.title,
                }
              : null;
          })
        );

        return {
          description: release.description,
          id: release._id,
          items: feedbackItems.filter(
            (f): f is NonNullable<typeof f> => f !== null
          ),
          publishedAt: release.publishedAt,
          title: release.title,
          version: release.version,
        };
      })
    );
  },
  returns: v.array(
    v.object({
      description: v.optional(v.string()),
      id: v.id("releases"),
      items: v.array(
        v.object({
          id: v.id("feedback"),
          status: feedbackStatus,
          title: v.string(),
        })
      ),
      publishedAt: v.optional(v.number()),
      title: v.string(),
      version: v.optional(v.string()),
    })
  ),
});

export const searchSimilarFeedback = internalQuery({
  args: {
    organizationId: v.id("organizations"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    const ideas = await findSimilarIdeas(ctx, org, args.title);
    return ideas.map((f) => ({
      _id: f._id,
      status: f.status,
      title: f.title,
      voteCount: f.voteCount,
    }));
  },
  returns: v.array(
    v.object({
      _id: v.id("feedback"),
      status: v.string(),
      title: v.string(),
      voteCount: v.number(),
    })
  ),
});
