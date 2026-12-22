import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { mutation, query } from "../_generated/server";
import { tagColorValidator } from "../feedback/tag_colors";
import { isOrgMemberViewer, requireOrgAdmin } from "../shared/access";
import {
  milestoneProgress,
  milestoneRequest,
  progressOf,
  requestsOfMilestone,
} from "./milestone_requests";

const MAX_MILESTONES = 100;
const PREVIEW_SIZE = 3;

const TIME_HORIZON_ORDER: Record<Doc<"milestones">["timeHorizon"], number> = {
  future: 5,
  half_year: 3,
  next_month: 1,
  next_quarter: 2,
  next_year: 4,
  now: 0,
};

const timeHorizon = v.union(
  v.literal("now"),
  v.literal("next_month"),
  v.literal("next_quarter"),
  v.literal("half_year"),
  v.literal("next_year"),
  v.literal("future")
);

const milestoneStatus = v.union(
  v.literal("active"),
  v.literal("completed"),
  v.literal("archived")
);

const milestoneFields = {
  _creationTime: v.number(),
  _id: v.id("milestones"),
  color: tagColorValidator,
  completedAt: v.optional(v.number()),
  createdAt: v.number(),
  description: v.optional(v.string()),
  emoji: v.optional(v.string()),
  isPublic: v.boolean(),
  name: v.string(),
  order: v.number(),
  organizationId: v.id("organizations"),
  progress: milestoneProgress,
  status: milestoneStatus,
  targetDate: v.optional(v.number()),
  timeHorizon,
  updatedAt: v.number(),
};

const byTime = (a: Doc<"milestones">, b: Doc<"milestones">): number =>
  TIME_HORIZON_ORDER[a.timeHorizon] - TIME_HORIZON_ORDER[b.timeHorizon] ||
  a.order - b.order;

const milestonesWith = (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  status: Doc<"milestones">["status"]
): Promise<Doc<"milestones">[]> =>
  ctx.db
    .query("milestones")
    .withIndex("by_org_status", (q) =>
      q.eq("organizationId", organizationId).eq("status", status)
    )
    .order("desc")
    .take(MAX_MILESTONES);

/**
 * Active and completed milestones. Visitors see the public ones. A page made for
 * customers asks for `publicOnly`, so members see there what visitors see.
 */
export const list = query({
  args: {
    organizationId: v.id("organizations"),
    publicOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db.get(args.organizationId);
    if (!org) {
      return [];
    }
    const isMember = await isOrgMemberViewer(ctx, org._id);
    if (!(isMember || org.isPublic)) {
      return [];
    }
    const seesAll = isMember && !args.publicOnly;
    const milestones = [
      ...(await milestonesWith(ctx, org._id, "active")),
      ...(await milestonesWith(ctx, org._id, "completed")),
    ];
    return await Promise.all(
      milestones
        .filter((milestone) => seesAll || milestone.isPublic)
        .sort(byTime)
        .map(async (milestone) => {
          const requests = await requestsOfMilestone(ctx, milestone._id, {
            isMember: seesAll,
            org,
          });
          return {
            ...milestone,
            feedbackPreview: requests.slice(0, PREVIEW_SIZE),
            progress: progressOf(requests),
          };
        })
    );
  },
  returns: v.array(
    v.object({ ...milestoneFields, feedbackPreview: v.array(milestoneRequest) })
  ),
});

export const get = query({
  args: { id: v.id("milestones"), publicOnly: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const milestone = await ctx.db.get(args.id);
    const org = milestone ? await ctx.db.get(milestone.organizationId) : null;
    if (!(milestone && org)) {
      return null;
    }
    const isMember = await isOrgMemberViewer(ctx, org._id);
    if (!(isMember || (org.isPublic && milestone.isPublic))) {
      return null;
    }

    const requests = await requestsOfMilestone(ctx, milestone._id, {
      isMember: isMember && !args.publicOnly,
      org,
    });
    const feedback = await Promise.all(
      requests.map(async (request) => {
        const stage = request.organizationStatusId
          ? await ctx.db.get(request.organizationStatusId)
          : null;
        return {
          ...request,
          organizationStatus: stage
            ? { color: stage.color, name: stage.name }
            : null,
        };
      })
    );
    return { ...milestone, feedback, progress: progressOf(requests) };
  },
  returns: v.union(
    v.null(),
    v.object({
      ...milestoneFields,
      feedback: v.array(
        milestoneRequest.extend({
          organizationStatus: v.union(
            v.null(),
            v.object({ color: tagColorValidator, name: v.string() })
          ),
        })
      ),
    })
  ),
});

const lastOrderIn = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  horizon: Doc<"milestones">["timeHorizon"]
): Promise<number> => {
  const siblings = await ctx.db
    .query("milestones")
    .withIndex("by_org_horizon", (q) =>
      q.eq("organizationId", organizationId).eq("timeHorizon", horizon)
    )
    .order("desc")
    .take(MAX_MILESTONES);
  return Math.max(-1, ...siblings.map((milestone) => milestone.order));
};

export const create = mutation({
  args: {
    color: tagColorValidator,
    description: v.optional(v.string()),
    emoji: v.optional(v.string()),
    isPublic: v.optional(v.boolean()),
    name: v.string(),
    organizationId: v.id("organizations"),
    targetDate: v.optional(v.number()),
    timeHorizon,
  },
  handler: async (ctx, args) => {
    await requireOrgAdmin(ctx, args.organizationId, "create milestones");
    const now = Date.now();
    return await ctx.db.insert("milestones", {
      ...args,
      createdAt: now,
      isPublic: args.isPublic ?? true,
      order:
        (await lastOrderIn(ctx, args.organizationId, args.timeHorizon)) + 1,
      status: "active",
      updatedAt: now,
    });
  },
  returns: v.id("milestones"),
});

export const update = mutation({
  args: {
    clearTargetDate: v.optional(v.boolean()),
    color: v.optional(tagColorValidator),
    description: v.optional(v.string()),
    emoji: v.optional(v.string()),
    id: v.id("milestones"),
    isPublic: v.optional(v.boolean()),
    name: v.optional(v.string()),
    status: v.optional(milestoneStatus),
    targetDate: v.optional(v.number()),
    timeHorizon: v.optional(timeHorizon),
  },
  handler: async (ctx, args) => {
    const milestone = await ctx.db.get(args.id);
    if (!milestone) {
      throw new ConvexError("Milestone not found");
    }
    await requireOrgAdmin(ctx, milestone.organizationId, "update milestones");

    const { id, clearTargetDate, ...changes } = args;
    const now = Date.now();
    await ctx.db.patch(id, {
      ...changes,
      ...(clearTargetDate ? { targetDate: undefined } : {}),
      ...(changes.status === undefined
        ? {}
        : {
            completedAt:
              changes.status === "completed"
                ? (milestone.completedAt ?? now)
                : undefined,
          }),
      updatedAt: now,
    });
    return id;
  },
  returns: v.id("milestones"),
});
