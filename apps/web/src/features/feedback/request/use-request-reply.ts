"use client";

import { useRef } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { useIsDraftOffered } from "@/features/feedback/request/reply/use-offered-draft";
import { useReplyDraft } from "@/features/feedback/request/reply/use-reply-draft";
import { useSuggestedReply } from "@/features/feedback/request/reply/use-suggested-reply";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { replyAuthor } from "@/features/feedback/request/thread/replies";
import { PAGE_KEYS } from "@/features/feedback/workspace/page-keys";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { personFirstName, personName } from "@/lib/person";

/** The reply being written, wherever it was started from. */
export function useRequestReply(request: RequestDetail, isAdmin: boolean) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const replyDraft = useReplyDraft(request._id);
  const { drafts, setMode, write } = replyDraft;
  const suggested = (text: string) => {
    setMode("reply");
    write("reply", () => ({ text }));
  };
  const { isSuggesting, suggest } = useSuggestedReply(request, (text) => {
    if (drafts.reply.text.trim() === "") {
      suggested(text);
    }
  });
  const isDraftOffered = useIsDraftOffered(request, drafts);
  const focus = () => inputRef.current?.focus();
  useHotkeys(
    "r",
    (event) => {
      event.preventDefault();
      focus();
    },
    PAGE_KEYS
  );

  const replyTo = (reply: Reply) => {
    const author = replyAuthor(reply);
    const mode = reply.isInternal ? "note" : drafts.mode;
    setMode(mode);
    write(mode, () => ({
      replyTo: {
        id: reply._id,
        name: personFirstName(author) ?? personName(author),
      },
    }));
    focus();
  };

  return {
    composer: {
      ...replyDraft,
      inputRef,
      isSuggesting,
      onSuggest: isAdmin ? suggest : undefined,
    },
    offered:
      isDraftOffered && !isSuggesting
        ? {
            onUse: (text: string) => {
              suggested(text);
              focus();
            },
            onWriteAnother: isAdmin ? suggest : undefined,
          }
        : null,
    replyTo,
  };
}
