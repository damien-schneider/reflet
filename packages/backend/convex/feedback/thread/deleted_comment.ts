import type { Doc, Id } from "../../_generated/dataModel";

type Comment = Doc<"comments">;

export const DELETED_COMMENT_BODY = "Comment deleted";

/** What is left of a comment that its author took back while others answered it. */
export const withoutItsWords = {
  agentName: undefined,
  attachments: undefined,
  authorId: undefined,
  body: "",
  externalUserId: undefined,
  isOfficial: false,
} satisfies Partial<Comment>;

/**
 * An empty place is only there for the answers under it. Somebody who can’t see
 * any of them, because they are team notes, does not see the place either.
 */
export const withoutEmptyPlaces = (oldestFirst: Comment[]): Comment[] => {
  const answered = new Set<Id<"comments">>();
  return oldestFirst
    .toReversed()
    .filter(({ _id, deletedAt, parentId }) => {
      const isShown = deletedAt === undefined || answered.has(_id);
      if (isShown && parentId) {
        answered.add(parentId);
      }
      return isShown;
    })
    .reverse();
};
