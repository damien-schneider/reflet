"use client";

import { useAtom } from "jotai";
import type { RequestId } from "@/features/feedback/workspace/types";
import type { ReplyDrafts, ReplyWords } from "@/store/requests";
import { NO_DRAFTS, replyDraftsAtom } from "@/store/requests";

export type ReplyMode = ReplyDrafts["mode"];

/** Each request keeps its own reply and note, also while another one is open. */
export function useReplyDraft(requestId: RequestId) {
  const [saved, setSaved] = useAtom(replyDraftsAtom);
  const drafts = saved[requestId] ?? NO_DRAFTS;
  const update = (next: (current: ReplyDrafts) => ReplyDrafts) =>
    setSaved((current) => ({
      ...current,
      [requestId]: next(current[requestId] ?? NO_DRAFTS),
    }));

  /** Changes the reply or the note, whichever is on screen by then. */
  const write = (
    mode: ReplyMode,
    words: (current: ReplyWords) => Partial<ReplyWords>
  ) =>
    update((current) => ({
      ...current,
      [mode]: { ...current[mode], ...words(current[mode]) },
    }));

  return {
    drafts,
    setMode: (mode: ReplyMode) => update((current) => ({ ...current, mode })),
    write,
  };
}

export type ReplyDraftState = ReturnType<typeof useReplyDraft>;
