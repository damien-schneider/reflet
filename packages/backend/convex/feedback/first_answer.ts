import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { nonUserActorName } from "../shared/actors";
import { hasStoredCounters } from "./voting/vote_counts";

const MAX_HISTORY = 200;
const MAX_MEMBERS = 1000;

/** The people of the organization, by user id. */
export async function teamIdsOf(
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<ReadonlySet<string>> {
  const members = await ctx.db
    .query("organizationMembers")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_MEMBERS);
  return new Set(members.map((member) => member.userId));
}

const isPerson = (actorId: string | undefined): boolean =>
  actorId !== undefined && nonUserActorName(actorId) === undefined;

/** Notes stay inside the team, so they never answer anybody. */
export const isTeamAnswer = (
  comment: Pick<Doc<"comments">, "authorId" | "isInternal" | "isOfficial">,
  teamIds: ReadonlySet<string>
): boolean =>
  !comment.isInternal &&
  (comment.isOfficial ||
    (comment.authorId !== undefined && teamIds.has(comment.authorId)));

/** When the team first replied in public. Notes do not count. */
export async function firstReplyAt(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  teamIds: ReadonlySet<string>
): Promise<number | undefined> {
  const comments = await ctx.db
    .query("comments")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .take(MAX_HISTORY);
  return comments.find((comment) => isTeamAnswer(comment, teamIds))?.createdAt;
}

async function firstStageMoveAt(
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<number | undefined> {
  const logs = await ctx.db
    .query("activityLogs")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .take(MAX_HISTORY);
  return logs.find(
    (log) => log.action === "status_changed" && isPerson(log.authorId)
  )?.createdAt;
}

/** The first answer as the conversation and the stage history tell it. */
export async function findFirstAnswer(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  teamIds: ReadonlySet<string>
): Promise<number | undefined> {
  const wasTouched = feedback.updatedAt > feedback.createdAt;
  const [replyAt, movedAt] = await Promise.all([
    feedback.commentCount > 0
      ? firstReplyAt(ctx, feedback, teamIds)
      : undefined,
    wasTouched ? firstStageMoveAt(ctx, feedback) : undefined,
  ]);
  const answers = [replyAt, movedAt].filter((at) => at !== undefined);
  return answers.length > 0 ? Math.min(...answers) : undefined;
}

/**
 * When the team first answered. Requests from before this was stored fall back
 * to their history.
 */
export async function firstAnsweredAtOf(
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  teamIds: ReadonlySet<string>
): Promise<number | undefined> {
  if (feedback.firstAnsweredAt !== undefined || hasStoredCounters(feedback)) {
    return feedback.firstAnsweredAt;
  }
  return await findFirstAnswer(ctx, feedback, teamIds);
}

/**
 * What to store next to the vote counters the first time an older request gets
 * them, so that its history is only read once.
 */
export async function settledFirstAnswer(
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<Pick<Doc<"feedback">, "firstAnsweredAt">> {
  if (hasStoredCounters(feedback)) {
    return {};
  }
  const teamIds = await teamIdsOf(ctx, feedback.organizationId);
  return { firstAnsweredAt: await firstAnsweredAtOf(ctx, feedback, teamIds) };
}

/**
 * Remembers that the team answered: a public reply by a member, an official
 * comment, or a stage move by a person. Only the first one counts, so calling
 * it for every answer is safe.
 */
export async function recordFirstAnswer(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  answeredAt = Date.now()
): Promise<void> {
  const { firstAnsweredAt } = feedback;
  if (firstAnsweredAt !== undefined && firstAnsweredAt <= answeredAt) {
    return;
  }
  const earlier = hasStoredCounters(feedback)
    ? undefined
    : await findFirstAnswer(
        ctx,
        feedback,
        await teamIdsOf(ctx, feedback.organizationId)
      );
  await ctx.db.patch(feedback._id, {
    firstAnsweredAt: Math.min(earlier ?? answeredAt, answeredAt),
  });
}

/** Call it after a stage change. Agents, the API and automation do not answer. */
export async function recordStageAnswer(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  move: { actorId: string; at?: number }
): Promise<void> {
  if (isPerson(move.actorId)) {
    await recordFirstAnswer(ctx, feedback, move.at);
  }
}

/** After a team comment is gone, another answer may have been the first. */
export async function refreshFirstAnswer(
  ctx: MutationCtx,
  feedbackId: Id<"feedback">
): Promise<void> {
  const feedback = await ctx.db.get(feedbackId);
  if (!feedback) {
    return;
  }
  const teamIds = await teamIdsOf(ctx, feedback.organizationId);
  await ctx.db.patch(feedbackId, {
    firstAnsweredAt: await findFirstAnswer(ctx, feedback, teamIds),
  });
}

/**
 * Whether a request can wait at all: somebody outside the team asked, and it is
 * still open or under review.
 */
const mayWait = (
  feedback: Doc<"feedback">,
  teamIds: ReadonlySet<string>
): boolean => {
  const { authorId, status } = feedback;
  const askedByCustomer =
    authorId === undefined || (isPerson(authorId) && !teamIds.has(authorId));
  return (
    askedByCustomer &&
    (status === "open" || status === "under_review") &&
    !(feedback.deletedAt || feedback.isMerged || feedback.isInternal)
  );
};

/** True while nobody replied in public and no person moved the request. */
export const isWaitingForAnswer = async (
  ctx: QueryCtx,
  feedback: Doc<"feedback">,
  teamIds: ReadonlySet<string>
): Promise<boolean> =>
  mayWait(feedback, teamIds) &&
  (await firstAnsweredAtOf(ctx, feedback, teamIds)) === undefined;
