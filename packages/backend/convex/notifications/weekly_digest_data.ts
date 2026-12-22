import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { readStageLog } from "../feedback/stage_log";
import { STATUS_DEFINITIONS } from "../organizations/status_definitions";
import { optedInEmailAddress } from "./team_alerts";

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DIGEST_LIST_SIZE = 5;
/** Moves read to fill the list: some are of requests deleted since. */
const MAX_MOVES_READ = 50;
/** Keeps the digest of a very large workspace inside one transaction. */
const MAX_REQUESTS_READ = 3000;
const MAX_VOTES_PER_REQUEST = 1000;
const MAX_MEMBERS = 500;

export interface WeeklyDigest {
  newFeedbackCount: number;
  statusChanges: {
    feedbackId: Id<"feedback">;
    from: string;
    title: string;
    to: string;
  }[];
  topFeedback: Pick<
    Doc<"feedback">,
    "_id" | "status" | "title" | "voteCount"
  >[];
  totalVotes: number;
}

const countVotesSince = async (
  ctx: MutationCtx,
  feedback: Doc<"feedback">[],
  since: number
): Promise<number> => {
  const votes = await Promise.all(
    feedback.map((item) =>
      ctx.db
        .query("feedbackVotes")
        .withIndex("by_feedback_created_at", (q) =>
          q.eq("feedbackId", item._id).gte("createdAt", since)
        )
        .take(MAX_VOTES_PER_REQUEST)
    )
  );
  return votes.reduce((total, itemVotes) => total + itemVotes.length, 0);
};

/** The latest moves of the week, of requests that can still be opened. */
const statusChangesSince = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  since: number
): Promise<WeeklyDigest["statusChanges"]> => {
  const logs = await ctx.db
    .query("activityLogs")
    .withIndex("by_organization_action_created_at", (q) =>
      q
        .eq("organizationId", organizationId)
        .eq("action", "status_changed")
        .gte("createdAt", since)
    )
    .order("desc")
    .take(MAX_MOVES_READ);
  const changes: WeeklyDigest["statusChanges"] = [];
  for (const log of logs) {
    const feedback = log.feedbackId && (await ctx.db.get(log.feedbackId));
    const { newStatus, oldStatus } = readStageLog(log);
    if (feedback && !feedback.deletedAt && newStatus && oldStatus) {
      changes.push({
        feedbackId: feedback._id,
        from: STATUS_DEFINITIONS[oldStatus].name,
        title: feedback.title,
        to: STATUS_DEFINITIONS[newStatus].name,
      });
    }
    if (changes.length === DIGEST_LIST_SIZE) {
      break;
    }
  }
  return changes;
};

const mostVoted = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<Doc<"feedback">[]> =>
  await ctx.db
    .query("feedback")
    .withIndex("by_org_approved_votes", (q) =>
      q.eq("organizationId", organizationId).eq("isApproved", true)
    )
    .order("desc")
    .filter((q) =>
      q.and(
        q.eq(q.field("deletedAt"), undefined),
        q.neq(q.field("isMerged"), true)
      )
    )
    .take(DIGEST_LIST_SIZE);

export const weeklyDigestOf = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<WeeklyDigest> => {
  const since = Date.now() - ONE_WEEK_MS;
  const feedback = await ctx.db
    .query("feedback")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .order("desc")
    .take(MAX_REQUESTS_READ);
  return {
    newFeedbackCount: feedback.filter(
      (item) => !item.deletedAt && item.createdAt >= since
    ).length,
    statusChanges: await statusChangesSince(ctx, organizationId, since),
    topFeedback: await mostVoted(ctx, organizationId),
    totalVotes: await countVotesSince(ctx, feedback, since),
  };
};

export const digestRecipientEmails = async (
  ctx: MutationCtx,
  organizationId: Id<"organizations">
): Promise<string[]> => {
  const members = await ctx.db
    .query("organizationMembers")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .take(MAX_MEMBERS);
  const emails: string[] = [];
  for (const member of members) {
    const email = await optedInEmailAddress(ctx, {
      preference: "emailOnWeeklyDigest",
      userId: member.userId,
    });
    if (email) {
      emails.push(email);
    }
  }
  return emails;
};
