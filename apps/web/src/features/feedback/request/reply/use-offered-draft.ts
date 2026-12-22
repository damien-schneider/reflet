"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import type { ReplyDraft } from "@/store/requests";

/** A drafted reply helps until somebody writes, or until the team answered. */
export function useIsDraftOffered(
  { _id, aiDraftReply, aiDraftReplyGeneratedAt = 0 }: RequestDetail,
  draft: ReplyDraft
): boolean {
  const replies = useQuery(
    api.feedback.comments.list,
    aiDraftReply ? { feedbackId: _id, sortBy: "newest" } : "skip"
  );
  if (!(aiDraftReply && replies) || draft.text.trim() !== "") {
    return false;
  }
  return !replies.some(
    ({ createdAt, isInternal, isTeam }) =>
      isTeam && !isInternal && createdAt > aiDraftReplyGeneratedAt
  );
}
