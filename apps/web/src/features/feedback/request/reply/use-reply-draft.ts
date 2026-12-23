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
 * What stays of a draft once `sent` is stored. A picture can arrive meanwhile,
 * and somebody can come back and start the next one.
 */
const restOf = (words: ReplyWords, sent: ReplyWords): ReplyWords => {
  const isNextOne = words.text !== sent.text;
  const isSameAnswer = words.replyTo?.id === sent.replyTo?.id;
  const sentFiles = new Set(sent.files);
  return {
    files: words.files.filter((file) => !sentFiles.has(file)),
    replyTo: isSameAnswer && !isNextOne ? null : words.replyTo,
    text: isNextOne ? words.text : "",
  };
};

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
    forget: (mode: ReplyMode, sent: ReplyWords) =>
      write(mode, (words) => restOf(words, sent)),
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
