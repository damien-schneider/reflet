"use client";

import { useAtom } from "jotai";
import { useState } from "react";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import type { ReplyDrafts, ReplyWords } from "@/store/requests";
import { NO_DRAFTS, replyDraftsAtom } from "@/store/requests";

export type ReplyMode = ReplyDrafts["mode"];

/** Whom it answers does not count: only words and pictures can be lost. */
export const isBlank = ({ files, text }: ReplyWords): boolean =>
  files.length === 0 && text.trim() === "";

/**
 * Each request keeps its own reply and note. One that outsiders cannot open
 * starts on the note, and stays there when a teammate approves it meanwhile.
 */
export function useReplyDraft({
  _id: requestId,
  publication,
}: Pick<RequestDetail, "_id" | "publication">) {
  const [saved, setSaved] = useAtom(replyDraftsAtom);
  const [isUntouchedNote, setIsUntouchedNote] = useState(
    publication !== "approved"
  );
  const kept = saved[requestId] ?? NO_DRAFTS;
  if (isUntouchedNote && !(isBlank(kept.note) && isBlank(kept.reply))) {
    setIsUntouchedNote(false);
  }
  const drafts: ReplyDrafts = isUntouchedNote
    ? { ...kept, mode: "note" }
    : kept;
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

  const setMode = (mode: ReplyMode) => {
    setIsUntouchedNote(false);
    update((current) => ({ ...current, mode }));
  };

  return {
    drafts,
    /** Call it before writing, so the draft on screen stays the open one. */
    keepMode: () => {
      if (isUntouchedNote) {
        setMode("note");
      }
    },
    setMode,
    write,
  };
}

export type ReplyDraftState = ReturnType<typeof useReplyDraft>;
