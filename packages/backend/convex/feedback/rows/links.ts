import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { otherOf, pendingPairs, staying } from "../../duplicates/pairs";
import { organizationTables } from "../../organizations/tableFields";
import { categoryVisibleToViewer } from "../categories/visibility";

const MAX_LINKS_PER_GROUP = 5000;
const MAX_MILESTONES = 100;

type RequestId = Id<"feedback">;

export const requestTag = v.object({
  ...organizationTables.tags.validator.fields,
  _creationTime: v.number(),
  _id: v.id("tags"),
  appliedByAi: v.boolean(),
});

export const requestMilestone = v.object({
  _id: v.id("milestones"),
  color: organizationTables.milestones.validator.fields.color,
  emoji: v.optional(v.string()),
  isPublic: v.boolean(),
  name: v.string(),
  status: organizationTables.milestones.validator.fields.status,
});

export const similarRequest = v.object({
  feedbackId: v.id("feedback"),
  pairId: v.id("duplicatePairs"),
  title: v.string(),
  voteCount: v.number(),
});

export type RequestTag = Infer<typeof requestTag>;
export type RequestMilestone = Infer<typeof requestMilestone>;
export type SimilarRequest = Infer<typeof similarRequest>;

function addTo<Value>(
  groups: Map<RequestId, Value[]>,
  key: RequestId,
  value: Value
): void {
  const group = groups.get(key);
  if (group) {
    group.push(value);
  } else {
    groups.set(key, [value]);
  }
}

/** Tags of every request of an organization, read once per tag. */
export async function tagsByRequest(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  isMember: boolean
): Promise<Map<RequestId, RequestTag[]>> {
  const tags = await ctx.db
    .query("tags")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .collect();
  const links = await Promise.all(
    tags
      .filter((tag) => categoryVisibleToViewer(tag, isMember))
      .map(async (tag) => {
        const rows = await ctx.db
          .query("feedbackTags")
          .withIndex("by_tag", (q) => q.eq("tagId", tag._id))
          .take(MAX_LINKS_PER_GROUP);
        return rows.map((link) => ({ link, tag }));
      })
  );
  const byRequest = new Map<RequestId, RequestTag[]>();
  const inOrder = links
    .flat()
    .sort((a, b) => a.link._creationTime - b.link._creationTime);
  for (const { link, tag } of inOrder) {
    const appliedByAi = link.appliedByAi ?? false;
    addTo(byRequest, link.feedbackId, { ...tag, appliedByAi });
  }
  return byRequest;
}

export const toRequestMilestone = (
  milestone: Doc<"milestones">
): RequestMilestone => ({
  _id: milestone._id,
  color: milestone.color,
  emoji: milestone.emoji,
  isPublic: milestone.isPublic,
  name: milestone.name,
  status: milestone.status,
});

export const milestoneVisibleTo = (
  milestone: Doc<"milestones">,
  isMember: boolean
): boolean =>
  milestone.status !== "archived" && (isMember || milestone.isPublic);

/** Active and completed milestones of every request, read once per milestone. */
export async function milestonesByRequest(
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  isMember: boolean
): Promise<Map<RequestId, RequestMilestone[]>> {
  const milestones = await ctx.db
    .query("milestones")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .order("desc")
    .take(MAX_MILESTONES);
  const links = await Promise.all(
    milestones
      .filter((milestone) => milestoneVisibleTo(milestone, isMember))
      .sort((a, b) => a.order - b.order)
      .map(async (milestone) => {
        const rows = await ctx.db
          .query("milestoneFeedback")
          .withIndex("by_milestone", (q) => q.eq("milestoneId", milestone._id))
          .take(MAX_LINKS_PER_GROUP);
        return rows.map(({ feedbackId }) => ({ feedbackId, milestone }));
      })
  );
  const byRequest = new Map<RequestId, RequestMilestone[]>();
  for (const { feedbackId, milestone } of links.flat()) {
    addTo(byRequest, feedbackId, toRequestMilestone(milestone));
  }
  return byRequest;
}

/**
 * "Looks like …" for the requests that would be merged into another one. The
 * one that would stay is not flagged, so a pair shows up once in a list.
 */
export async function similarByRequest(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<Map<RequestId, SimilarRequest>> {
  const byRequest = new Map<RequestId, SimilarRequest>();
  const weakestFirst = (await pendingPairs(ctx, organizationId)).sort(
    (x, y) => x.pair.similarityScore - y.pair.similarityScore
  );
  for (const { a, b, pair } of weakestFirst) {
    const { stays } = staying(a, b);
    byRequest.set(otherOf(pair, stays._id), {
      feedbackId: stays._id,
      pairId: pair._id,
      title: stays.title,
      voteCount: stays.voteCount,
    });
  }
  return byRequest;
}
