"use client";

import { useAtom } from "jotai";
import type { RequestId } from "@/features/feedback/workspace/types";
import type { ReplyDraft } from "@/store/requests";
import { EMPTY_DRAFT, replyDraftsAtom } from "@/store/requests";

/** Each request keeps its own draft, also while somebody reads another one. */
export function useReplyDraft(requestId: RequestId) {
  const [drafts, setDrafts] = useAtom(replyDraftsAtom);
  const draft = drafts[requestId] ?? EMPTY_DRAFT;
  const change = (
    next: Partial<ReplyDraft> | ((current: ReplyDraft) => Partial<ReplyDraft>)
  ) =>
    setDrafts((current) => {
      const before = current[requestId] ?? EMPTY_DRAFT;
      const patch = typeof next === "function" ? next(before) : next;
      return { ...current, [requestId]: { ...before, ...patch } };
    });
  return { change, draft };
}

export type ReplyDraftState = ReturnType<typeof useReplyDraft>;
