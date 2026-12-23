import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { isMergeable, otherOf, pairsOf } from "../../duplicates/pairs";
import { isFeedbackPubliclyVisible } from "../public_projection";
import type { RequestMilestone, SimilarRequest } from "../rows/links";
import { milestoneVisibleTo, toRequestMilestone } from "../rows/links";

const MAX_LINKS = 20;

export const releaseValidator = v.object({
  _id: v.id("releases"),
  publishedAt: v.union(v.number(), v.null()),
  title: v.string(),
  version: v.union(v.string(), v.null()),
});

export const linkedRequest = v.object({
  _id: v.id("feedback"),
  title: v.string(),
});

type LinkedRelease = Infer<typeof releaseValidator>;
type LinkedRequest = Infer<typeof linkedRequest>;

/** The published release it shipped in, or for members the draft it is in. */
export async function releaseOf(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  isMember: boolean
): Promise<LinkedRelease | null> {
  const links = await ctx.db
    .query("releaseFeedback")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .order("desc")
    .take(MAX_LINKS);
  const releases = (
    await Promise.all(links.map((link) => ctx.db.get(link.releaseId)))
  ).filter((release) => release !== null);
  const published = releases
    .filter((release) => release.publishedAt !== undefined)
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0))[0];
  const release = published ?? (isMember ? releases[0] : undefined);
  return release
    ? {
        _id: release._id,
        publishedAt: release.publishedAt ?? null,
        title: release.title,
        version: release.version ?? null,
      }
    : null;
}

export async function milestonesOf(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  isMember: boolean
): Promise<RequestMilestone[]> {
  const links = await ctx.db
    .query("milestoneFeedback")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .take(MAX_LINKS);
  const milestones = await Promise.all(
    links.map((link) => ctx.db.get(link.milestoneId))
  );
  return milestones
    .filter((milestone) => milestone !== null)
    .filter((milestone) => milestoneVisibleTo(milestone, isMember))
    .sort((a, b) => a.order - b.order)
    .map(toRequestMilestone);
}

/** The request that looks most like this one and still waits for a decision. */
export async function similarTo(
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<SimilarRequest | null> {
  if (!isMergeable(feedback)) {
    return null;
  }
  const pairs = (await pairsOf(ctx, feedback._id))
    .filter((pair) => pair.status === "pending")
    .sort((a, b) => b.similarityScore - a.similarityScore);
  for (const pair of pairs) {
    const other = await ctx.db.get(otherOf(pair, feedback._id));
    if (isMergeable(other)) {
      return {
        feedbackId: other._id,
        pairId: pair._id,
        title: other.title,
        voteCount: other.voteCount,
      };
    }
  }
  return null;
}

/** Where a merged request went. Visitors only learn about a public one. */
export async function mergedIntoOf(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  viewer: { isMember: boolean; organization: Doc<"organizations"> }
): Promise<LinkedRequest | null> {
  const target = feedback.mergedIntoId
    ? await ctx.db.get(feedback.mergedIntoId)
    : null;
  const isVisible =
    target !== null &&
    !target.deletedAt &&
    (viewer.isMember || isFeedbackPubliclyVisible(viewer.organization, target));
  return isVisible ? { _id: target._id, title: target.title } : null;
}

/** The requests that were merged into this one, latest first. */
export async function mergedInto(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<LinkedRequest[]> {
  const merged = await ctx.db
    .query("feedback")
    .withIndex("by_merged_into", (q) => q.eq("mergedIntoId", feedbackId))
    .order("desc")
    .take(MAX_LINKS);
  return merged
    .filter((request) => !request.deletedAt)
    .map(({ _id, title }) => ({ _id, title }));
}
