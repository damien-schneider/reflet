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
  const { change, draft } = useReplyDraft(request._id);
  const { isSuggesting, suggest } = useSuggestedReply(request, (text) =>
    change((current) => (current.text.trim() ? {} : { mode: "reply", text }))
  );
  const isDraftOffered = useIsDraftOffered(request, draft);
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
    change({
      mode: reply.isInternal ? "note" : draft.mode,
      replyTo: {
        id: reply._id,
        name: personFirstName(author) ?? personName(author),
      },
    });
    focus();
  };

  return {
    composer: {
      change,
      draft,
      inputRef,
      isSuggesting,
      onSuggest: isAdmin ? suggest : undefined,
    },
    offered:
      isDraftOffered && !isSuggesting
        ? {
            onUse: (text: string) => {
              change({ mode: "reply", text });
              focus();
            },
            onWriteAnother: isAdmin ? suggest : undefined,
          }
        : null,
    replyTo,
  };
}
