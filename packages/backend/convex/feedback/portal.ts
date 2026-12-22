import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { query } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { sortColumnsByLifecycle } from "../organizations/status_definitions";
import { compareInLane } from "../roadmap/lane_order";
import {
  createIdeaPresenter,
  portalIdeaValidator,
  shippedAt,
} from "./portal_idea";
import {
  findIdeas,
  findSimilarIdeas,
  isPortalIdea,
  readablePortal,
  readStages,
} from "./portal_ideas";
import { publicationState } from "./property_values";
import { excerptOf } from "./rows/excerpt";
import { stageValidator } from "./rows/request_card";

const DEFAULT_IDEAS = 20;
const MAX_IDEAS = 200;
const MAX_HELD_IDEAS = 20;
const MAX_AUTHOR_IDEAS_READ = 100;

const MAX_ROADMAP_READ = 3000;
const MAX_LANE_IDEAS = 50;
const MAX_SHIPPED_IDEAS = 10;
const MAX_IN_REVIEW_IDEAS = 10;

const presenterFor = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
) => {
  const columns = await readStages(ctx, organizationId);
  const stages = new Map(columns.map((column) => [column._id, column]));
  return await createIdeaPresenter(ctx, { id: organizationId, stages });
};

/** The ideas page. Ask for a larger `limit` to show more; the list stays live. */
export const listIdeas = query({
  args: {
    limit: v.optional(v.number()),
    organizationId: v.id("organizations"),
    search: v.optional(v.string()),
    sort: v.optional(
      v.union(v.literal("top"), v.literal("new"), v.literal("trending"))
    ),
    statusIds: v.optional(v.array(v.id("organizationStatuses"))),
    tagIds: v.optional(v.array(v.id("tags"))),
  },
  handler: async (ctx, args) => {
    const { limit = DEFAULT_IDEAS, organizationId, sort = "top" } = args;
    if (!(await readablePortal(ctx, organizationId))) {
      return { hasMore: false, isTotalExact: true, items: [], total: 0 };
    }
    const { ideas, isTotalExact } = await findIdeas(ctx, organizationId, {
      ...args,
      sort,
    });
    const shown = ideas.slice(0, Math.min(Math.max(limit, 1), MAX_IDEAS));
    const present = await presenterFor(ctx, organizationId);
    return {
      hasMore: ideas.length > shown.length && shown.length < MAX_IDEAS,
      isTotalExact,
      items: await Promise.all(shown.map(present)),
      total: ideas.length,
    };
  },
  returns: v.object({
    hasMore: v.boolean(),
    // False on boards too large to count: say "1000+".
    isTotalExact: v.boolean(),
    items: v.array(portalIdeaValidator),
    total: v.number(),
  }),
});

/** Ideas close to the title being typed, so people vote instead of posting twice. */
export const similarIdeas = query({
  args: { organizationId: v.id("organizations"), title: v.string() },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    const ideas = await findSimilarIdeas(ctx, org, args.title);
    if (ideas.length === 0) {
      return [];
    }
    const present = await presenterFor(ctx, args.organizationId);
    return await Promise.all(ideas.map(present));
  },
  returns: v.array(portalIdeaValidator),
});

/** What the signed-in person sent and the team hasn't reviewed yet. Nobody else sees it here. */
export const listMyHeldIdeas = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const [org, user] = await Promise.all([
      readablePortal(ctx, args.organizationId),
      authComponent.safeGetAuthUser(ctx),
    ]);
    if (!(org && user)) {
      return [];
    }
    const mine = await ctx.db
      .query("feedback")
      .withIndex("by_org_author", (q) =>
        q.eq("organizationId", org._id).eq("authorId", user._id)
      )
      .order("desc")
      .take(MAX_AUTHOR_IDEAS_READ);
    return mine
      .filter(
        (feedback) =>
          publicationState(feedback) === "pending" &&
          !(feedback.deletedAt || feedback.isMerged)
      )
      .slice(0, MAX_HELD_IDEAS)
      .map((feedback) => ({
        _id: feedback._id,
        createdAt: feedback.createdAt,
        description: feedback.description,
        excerpt: excerptOf(feedback.description),
        title: feedback.title,
      }));
  },
  returns: v.array(
    v.object({
      _id: v.id("feedback"),
      createdAt: v.number(),
      description: v.string(),
      excerpt: v.string(),
      title: v.string(),
    })
  ),
});

const roadmapLane = v.object({
  items: v.array(portalIdeaValidator),
  stage: stageValidator,
  total: v.number(),
});

type Feedback = Doc<"feedback">;
type Lane = Infer<typeof roadmapLane>;

const readLane = async (
  ctx: QueryCtx,
  column: Doc<"organizationStatuses">,
  limit: number
): Promise<Feedback[]> => {
  const requests = await ctx.db
    .query("feedback")
    .withIndex("by_org_status_id", (q) =>
      q.eq("organizationStatusId", column._id)
    )
    .order("desc")
    .take(limit);
  return requests.filter(isPortalIdea);
};

const byVotes = (a: Feedback, b: Feedback): number =>
  b.voteCount - a.voteCount || b.createdAt - a.createdAt;

/** Shipped: the newest few. Before that: the order the team dragged them in. */
const shownInLane = (ideas: Feedback[], isShipped: boolean): Feedback[] =>
  isShipped
    ? ideas
        .sort((a, b) => shippedAt(b) - shippedAt(a))
        .slice(0, MAX_SHIPPED_IDEAS)
    : ideas.sort(compareInLane).slice(0, MAX_LANE_IDEAS);

const isInReview = (column: Doc<"organizationStatuses">): boolean =>
  column.semanticStatus === "open" || column.semanticStatus === "under_review";

/**
 * The read-only roadmap: planned, building and shipped stages in order, plus
 * what is still in review. Closed ideas are left out.
 */
export const listRoadmap = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    if (!(await readablePortal(ctx, args.organizationId))) {
      return { inReview: { items: [], total: 0 }, lanes: [] };
    }
    const columns = sortColumnsByLifecycle(
      await readStages(ctx, args.organizationId)
    ).filter((column) => column.semanticStatus !== "closed");
    const perLane = Math.floor(MAX_ROADMAP_READ / Math.max(columns.length, 1));
    const present = await createIdeaPresenter(ctx, {
      id: args.organizationId,
      stages: new Map(columns.map((column) => [column._id, column])),
    });

    const readAll = async (wanted: Doc<"organizationStatuses">[]) =>
      await Promise.all(wanted.map((column) => readLane(ctx, column, perLane)));

    const laneColumns = columns.filter((column) => !isInReview(column));
    const laneIdeas = await readAll(laneColumns);
    const lanes = await Promise.all(
      laneColumns.map(async (column, index): Promise<Lane> => {
        const ideas = laneIdeas[index] ?? [];
        const { _id, color, icon, name, semanticStatus } = column;
        const shown = shownInLane(ideas, semanticStatus === "completed");
        return {
          items: await Promise.all(shown.map(present)),
          stage: { _id, color, icon, name, semanticStatus },
          total: ideas.length,
        };
      })
    );
    const inReview = (await readAll(columns.filter(isInReview))).flat();
    const topInReview = inReview.sort(byVotes).slice(0, MAX_IN_REVIEW_IDEAS);
    return {
      inReview: {
        items: await Promise.all(topInReview.map(present)),
        total: inReview.length,
      },
      lanes,
    };
  },
  returns: v.object({
    inReview: v.object({
      items: v.array(portalIdeaValidator),
      total: v.number(),
    }),
    lanes: v.array(roadmapLane),
  }),
});
