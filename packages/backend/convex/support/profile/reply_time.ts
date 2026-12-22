import type { Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";

const WINDOW_MS = 90 * 24 * 60 * 60 * 1000;
export const MIN_ANSWERED_CONVERSATIONS = 10;
const MAX_SAMPLED_CONVERSATIONS = 200;

const median = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? upper) + upper) / 2
    : upper;
};

/**
 * Null until enough conversations were answered for the number to mean
 * something. Uses the latest answers when there are more than the sample.
 */
export const medianFirstReplyMs = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">
): Promise<number | null> => {
  const answered = await ctx.db
    .query("supportConversations")
    .withIndex("by_org_first_replied", (q) =>
      q
        .eq("organizationId", organizationId)
        .gte("firstRepliedAt", Date.now() - WINDOW_MS)
    )
    .order("desc")
    .take(MAX_SAMPLED_CONVERSATIONS);
  if (answered.length < MIN_ANSWERED_CONVERSATIONS) {
    return null;
  }
  return median(
    answered.map(({ createdAt, firstRepliedAt }) =>
      Math.max(0, (firstRepliedAt ?? createdAt) - createdAt)
    )
  );
};
