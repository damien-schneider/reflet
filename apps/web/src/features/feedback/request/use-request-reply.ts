"use client";

import { useRef } from "react";
import { useIsDraftOffered } from "@/features/feedback/request/reply/use-offered-draft";
import {
  isBlank,
  useReplyDraft,
} from "@/features/feedback/request/reply/use-reply-draft";
import { useSuggestedReply } from "@/features/feedback/request/reply/use-suggested-reply";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { replyAuthor } from "@/features/feedback/request/thread/replies";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { personFirstName, personName } from "@/lib/person";

/** The reply being written, wherever it was started from. */
export function useRequestReply(request: RequestDetail, isAdmin: boolean) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const replyDraft = useReplyDraft(request);
  const { drafts, setMode, write } = replyDraft;
  const fillReply = (text: string) => write("reply", () => ({ text }));
  const { isSuggesting, suggest } = useSuggestedReply(request, (text) => {
    if (isBlank(drafts.reply)) {
      fillReply(text);
    }
  });
  const isDraftOffered = useIsDraftOffered(request, drafts);
  const focus = () => inputRef.current?.focus();
  useKeyboardShortcuts({ r: focus });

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
              setMode("reply");
              fillReply(text);
              focus();
            },
            onWriteAnother: isAdmin
              ? () => {
                  setMode("reply");
                  suggest();
                }
              : undefined,
          }
        : null,
    replyTo,
  };
}
