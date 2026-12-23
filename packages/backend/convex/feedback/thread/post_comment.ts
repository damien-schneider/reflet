import { ConvexError } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { recordFirstAnswer } from "../first_answer";
import { notifyOfComment } from "./notify_comment";

export interface CommentDraft {
  agentName?: string;
  attachments?: string[];
  authorId?: string;
  body: string;
  externalUserId?: Id<"externalUsers">;
  isInternal?: boolean;
  isOfficial: boolean;
  parentId?: Id<"comments">;
}

async function parentOf(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  options: { canSeeNotes: boolean; parentId: Id<"comments"> | undefined }
): Promise<Doc<"comments"> | null> {
  if (!options.parentId) {
    return null;
  }
  const parent = await ctx.db.get(options.parentId);
  const isReachable =
    parent?.feedbackId === feedback._id &&
    parent.deletedAt === undefined &&
    (options.canSeeNotes || !parent.isInternal);
  if (!isReachable) {
    throw new ConvexError("The comment you’re replying to no longer exists.");
  }
  return parent;
}

/**
 * The one way a comment is written, from the app, the portal, the widget and
 * the API. A note, or a reply to one, stays inside the team: it is counted apart,
 * does not answer anybody and only notifies members.
 */
export async function postComment(
  ctx: MutationCtx,
  feedback: Doc<"feedback">,
  options: { draft: CommentDraft; isMember: boolean }
): Promise<Id<"comments">> {
  const { draft, isMember } = options;
  const parent = await parentOf(ctx, feedback, {
    canSeeNotes: isMember,
    parentId: draft.parentId,
  });
  const isNote = isMember && Boolean(draft.isInternal || parent?.isInternal);
  const now = Date.now();
  const commentId = await ctx.db.insert("comments", {
    ...draft,
    createdAt: now,
    feedbackId: feedback._id,
    isInternal: isNote || undefined,
    updatedAt: now,
  });

  if (isNote) {
    await ctx.db.patch(feedback._id, {
      noteCount: (feedback.noteCount ?? 0) + 1,
    });
  } else {
    await ctx.db.patch(feedback._id, {
      commentCount: feedback.commentCount + 1,
      updatedAt: now,
    });
    if (isMember || draft.isOfficial) {
      await recordFirstAnswer(ctx, feedback, now);
    }
  }

  const comment = await ctx.db.get(commentId);
  if (comment) {
    await notifyOfComment(ctx, comment);
  }
  return commentId;
}
