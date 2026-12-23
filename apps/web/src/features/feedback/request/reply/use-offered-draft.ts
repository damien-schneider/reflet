"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { useSideQuery } from "@/hooks/use-side-query";
import type { ReplyDrafts } from "@/store/requests";

/** A drafted reply helps until somebody writes, or until the team answered. */
export function useIsDraftOffered(
  { _id, aiDraftReply, aiDraftReplyGeneratedAt = 0 }: RequestDetail,
  { reply }: ReplyDrafts
): boolean {
  const { data: replies } = useSideQuery(
    api.feedback.comments.list,
    aiDraftReply ? { feedbackId: _id, sortBy: "newest" } : "skip"
  );
  if (!(aiDraftReply && replies) || reply.text.trim() !== "") {
    return false;
  }
  return !replies.some(
    ({ createdAt, isInternal, isTeam }) =>
      isTeam && !isInternal && createdAt > aiDraftReplyGeneratedAt
  );
}
