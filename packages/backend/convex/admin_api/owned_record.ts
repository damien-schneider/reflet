import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { apiError } from "../shared/api_errors";

/** What the API calls the records it takes an id of. */
const RECORD_NAMES = {
  duplicatePairs: "Duplicate pair",
  feedback: "Feedback",
  feedbackScreenshots: "Screenshot",
  invitations: "Invitation",
  milestones: "Milestone",
  organizationStatuses: "Stage",
  releases: "Release",
  surveys: "Survey",
  tags: "Tag",
} as const;

type OwnedTable = keyof typeof RECORD_NAMES;

interface Owned<T extends OwnedTable> {
  id: Id<T>;
  organizationId: Id<"organizations">;
}

/** A record of the workspace the key belongs to. Any other answers 404. */
export async function requireOwned<T extends OwnedTable>(
  ctx: QueryCtx,
  table: T,
  { id, organizationId }: Owned<T>
): Promise<Doc<T>> {
  const record = await ctx.db.get(id);
  if (record?.organizationId !== organizationId) {
    throw apiError("not_found", `${RECORD_NAMES[table]} not found`);
  }
  return record;
}

/** A comment belongs to the workspace of its request. */
export async function requireOwnedComment(
  ctx: QueryCtx,
  {
    commentId,
    organizationId,
  }: { commentId: Id<"comments">; organizationId: Id<"organizations"> }
): Promise<{ comment: Doc<"comments">; feedback: Doc<"feedback"> }> {
  const comment = await ctx.db.get(commentId);
  const feedback = comment && (await ctx.db.get(comment.feedbackId));
  if (!comment || feedback?.organizationId !== organizationId) {
    throw apiError("not_found", "Comment not found");
  }
  return { comment, feedback };
}

/** A comment its author took back only keeps its place, so nothing can be done to it. */
export async function requireReadableComment(
  ctx: QueryCtx,
  target: Parameters<typeof requireOwnedComment>[1]
): ReturnType<typeof requireOwnedComment> {
  const owned = await requireOwnedComment(ctx, target);
  if (owned.comment.deletedAt) {
    throw apiError("not_found", "Comment not found");
  }
  return owned;
}
