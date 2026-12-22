import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { authComponent } from "../auth/auth";
import { feedbackStatus } from "../shared/validators";
import { getFeedbackCategories } from "./categories/visibility";
import { teamIdsOf } from "./first_answer";
import { createPersonResolver } from "./people/person";
import { excerptOf } from "./rows/excerpt";
import { stageValidator, toStage } from "./rows/request_card";

/** An idea as anybody may see it on the portal. */
export const portalIdeaValidator = v.object({
  _id: v.id("feedback"),
  author: v.object({
    image: v.union(v.string(), v.null()),
    isTeam: v.boolean(),
    // Null for visitors without an account. Never an email.
    name: v.union(v.string(), v.null()),
  }),
  commentCount: v.number(),
  createdAt: v.number(),
  excerpt: v.string(),
  hasVoted: v.boolean(),
  isPinned: v.boolean(),
  semanticStatus: feedbackStatus,
  shippedAt: v.union(v.number(), v.null()),
  stage: v.union(stageValidator, v.null()),
  tags: v.array(
    v.object({ _id: v.id("tags"), color: v.string(), name: v.string() })
  ),
  title: v.string(),
  voteCount: v.number(),
  voteType: v.union(v.literal("upvote"), v.literal("downvote"), v.null()),
});

export type PortalIdea = Infer<typeof portalIdeaValidator>;

type Stages = ReadonlyMap<
  Id<"organizationStatuses">,
  Doc<"organizationStatuses">
>;

/** Accounts made with an email link can carry the address as their name. */
const publicName = (name: string | null): string | null =>
  name && !name.includes("@") ? name : null;

const voteOf = async (
  ctx: QueryCtx,
  feedbackId: Id<"feedback">,
  userId: string | undefined
): Promise<PortalIdea["voteType"]> => {
  const vote = userId
    ? await ctx.db
        .query("feedbackVotes")
        .withIndex("by_feedback_user", (q) =>
          q.eq("feedbackId", feedbackId).eq("userId", userId)
        )
        .first()
    : null;
  return vote?.voteType ?? null;
};

/** Everybody gets the same public fields, plus the vote of whoever is looking. */
export const createIdeaPresenter = async (
  ctx: QueryCtx,
  org: { id: Id<"organizations">; stages: Stages }
) => {
  const [viewer, teamIds] = await Promise.all([
    authComponent.safeGetAuthUser(ctx),
    teamIdsOf(ctx, org.id),
  ]);
  const people = createPersonResolver(ctx, { isMember: false, teamIds });

  return async (feedback: Doc<"feedback">): Promise<PortalIdea> => {
    const [author, tags, voteType] = await Promise.all([
      people.authorOf(feedback),
      getFeedbackCategories(ctx, feedback._id, false),
      voteOf(ctx, feedback._id, viewer?._id),
    ]);
    const { organizationStatusId } = feedback;
    const stage = toStage(
      organizationStatusId ? org.stages.get(organizationStatusId) : null
    );
    const semanticStatus = stage?.semanticStatus ?? feedback.status;
    return {
      _id: feedback._id,
      author: {
        image: author.image,
        isTeam: author.kind === "team",
        name: publicName(author.name),
      },
      commentCount: feedback.commentCount,
      createdAt: feedback.createdAt,
      excerpt: excerptOf(feedback.description),
      hasVoted: voteType !== null,
      isPinned: feedback.isPinned,
      semanticStatus,
      shippedAt: semanticStatus === "completed" ? shippedAt(feedback) : null,
      stage,
      tags: tags.map(({ _id, color, name }) => ({ _id, color, name })),
      title: feedback.title,
      voteCount: feedback.voteCount,
      voteType,
    };
  };
};

export const shippedAt = (feedback: Doc<"feedback">): number =>
  feedback.completedAt ?? feedback.updatedAt;
