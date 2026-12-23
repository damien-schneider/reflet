import type { Doc, Id } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";

export const seedTag = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  overrides: Partial<Doc<"tags">> = {}
): Promise<Id<"tags">> =>
  ctx.db.insert("tags", {
    color: "blue",
    createdAt: Date.now(),
    name: "Portal",
    organizationId,
    slug: "portal",
    ...overrides,
  });

export const seedStage = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  overrides: Partial<Doc<"organizationStatuses">> = {}
): Promise<Id<"organizationStatuses">> =>
  ctx.db.insert("organizationStatuses", {
    color: "gray",
    createdAt: Date.now(),
    name: "Up next",
    order: 0,
    organizationId,
    semanticStatus: "planned",
    updatedAt: Date.now(),
    ...overrides,
  });

/** A milestone holding the given requests. */
export async function seedMilestone(
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  milestone: Partial<Doc<"milestones">> & { holds: Id<"feedback">[] }
): Promise<Id<"milestones">> {
  const { holds, ...overrides } = milestone;
  const milestoneId = await ctx.db.insert("milestones", {
    color: "gray",
    createdAt: Date.now(),
    isPublic: true,
    name: "January",
    order: 0,
    organizationId,
    status: "active",
    timeHorizon: "now",
    updatedAt: Date.now(),
    ...overrides,
  });
  for (const feedbackId of holds) {
    await ctx.db.insert("milestoneFeedback", {
      addedAt: Date.now(),
      feedbackId,
      milestoneId,
    });
  }
  return milestoneId;
}

/** A release that ships the given request. */
export async function seedRelease(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  overrides: Partial<Doc<"releases">> = {}
): Promise<Id<"releases">> {
  const releaseId = await ctx.db.insert("releases", {
    createdAt: Date.now(),
    organizationId: feedback.organizationId,
    title: "Winter",
    updatedAt: Date.now(),
    ...overrides,
  });
  await ctx.db.insert("releaseFeedback", {
    createdAt: Date.now(),
    feedbackId: feedback._id,
    releaseId,
  });
  return releaseId;
}

export const seedPair = (
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  otherId: Id<"feedback">
): Promise<Id<"duplicatePairs">> =>
  ctx.db.insert("duplicatePairs", {
    detectedAt: Date.now(),
    feedbackIdA: feedback._id,
    feedbackIdB: otherId,
    organizationId: feedback.organizationId,
    similarityScore: 0.9,
    status: "pending",
  });
