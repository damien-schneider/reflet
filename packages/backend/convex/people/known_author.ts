import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { getOrgMembership } from "../shared/membership";

export interface ProfileScope {
  /** Admins read the inbox, so only they see traces of it. */
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}

/** Votes and comments are not stored per workspace, so only recent ones count. */
const RECENT_TRACES = 100;

const isRequestHere = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  feedbackId: Id<"feedback">
): Promise<boolean> =>
  (await ctx.db.get(feedbackId))?.organizationId === organizationId;

const hasVotedOrCommentedHere = async (
  ctx: QueryCtx,
  organizationId: Id<"organizations">,
  userId: string
): Promise<boolean> => {
  const votes = await ctx.db
    .query("feedbackVotes")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .order("desc")
    .take(RECENT_TRACES);
  const comments = await ctx.db
    .query("comments")
    .withIndex("by_author", (q) => q.eq("authorId", userId))
    .order("desc")
    .take(RECENT_TRACES);
  const feedbackIds = new Set(
    [...votes, ...comments].map(({ feedbackId }) => feedbackId)
  );
  for (const feedbackId of feedbackIds) {
    if (await isRequestHere(ctx, organizationId, feedbackId)) {
      return true;
    }
  }
  return false;
};

/**
 * Whether an author id ever did something in this workspace. Without it, any
 * member could look up the name and email of any user of Reflet by id.
 */
export const isKnownAuthor = async (
  ctx: QueryCtx,
  scope: ProfileScope,
  userId: string
): Promise<boolean> => {
  const { isAdmin, organizationId } = scope;
  if (await getOrgMembership(ctx, organizationId, userId)) {
    return true;
  }
  const request = await ctx.db
    .query("feedback")
    .withIndex("by_org_author", (q) =>
      q.eq("organizationId", organizationId).eq("authorId", userId)
    )
    .first();
  if (request) {
    return true;
  }
  const conversation =
    isAdmin &&
    (await ctx.db
      .query("supportConversations")
      .withIndex("by_org_user", (q) =>
        q.eq("organizationId", organizationId).eq("userId", userId)
      )
      .first());
  return (
    Boolean(conversation) ||
    (await hasVotedOrCommentedHere(ctx, organizationId, userId))
  );
};
