"use client";

import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { KeyboardEvent } from "react";
import { useRef } from "react";
import { Composer } from "@/components/message/composer/composer";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import { useReplyDraft } from "@/features/inbox/hooks/draft/use-reply-draft";
import { useSendReply } from "@/features/inbox/hooks/draft/use-send-reply";
import { useSuggestReply } from "@/features/inbox/hooks/draft/use-suggest-reply";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";
import {
  conversationEmail,
  conversationPerson,
  shortName,
} from "@/features/inbox/lib/person/conversation-person";
import { deliveryNote } from "@/features/inbox/lib/thread/delivery-note";
import { DraftFiles } from "@/features/support/components/thread/draft-files";
import { useDraftFiles } from "@/features/support/hooks/use-draft-files";
import { acceptsReplies } from "@/features/support/lib/conversation-status";
import { ATTACHMENT_ACCEPT } from "@/features/support/lib/draft-files";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useMinute } from "@/hooks/use-minute";
import { personFirstName } from "@/lib/person";

const isEnter = (event: KeyboardEvent) =>
  event.key === "Enter" && (event.metaKey || event.ctrlKey);

/** Cmd or Ctrl + Shift + Enter sends and closes in one go. Escape steps out. */
function useComposerKeys() {
  const closesAfterRef = useRef(false);
  return {
    closesAfterRef,
    onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => {
      closesAfterRef.current = isEnter(event) && event.shiftKey;
      if (event.key === "Escape" && event.target instanceof HTMLElement) {
        event.target.blur();
      }
    },
  };
}

interface ReplyComposerProps {
  conversation: InboxConversation;
  onClose: () => void;
  /** The thread shows the end, wherever people were reading. */
  onSent: () => void;
  organizationId: Id<"organizations">;
}

const nameOf = (conversation: InboxConversation): string | null =>
  personFirstName(conversationPerson(conversation)) ??
  conversationEmail(conversation);

function useAudience(conversation: InboxConversation) {
  return deliveryNote({
    channel: conversation.emailChannel,
    lastNoticeAt: conversation.customerNoticeSentAt,
    name: shortName(conversation),
    now: useMinute() ?? 0,
  });
}

/** Mount one per conversation (`key`): a draft never moves to somebody else. */
export function ReplyComposer({
  conversation,
  onClose,
  onSent,
  organizationId,
}: ReplyComposerProps) {
  const conversationId = conversation._id;
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { closesAfterRef, onKeyDownCapture } = useComposerKeys();
  const draft = useReplyDraft(conversationId);
  const files = useDraftFiles({ conversationId, organizationId });
  const send = useSendReply(conversationId, files);
  const { isSuggesting, suggest } = useSuggestReply(conversationId, () =>
    inputRef.current?.focus()
  );
  const canReply = acceptsReplies(conversation.status);
  const isReply = draft.mode === "reply";

  const write = (mode: ComposerMode) => {
    draft.setMode(mode);
    inputRef.current?.focus();
  };
  useKeyboardShortcuts(
    { n: () => write("note"), r: () => write("reply") },
    { enabled: canReply }
  );

  return (
    <div onKeyDownCapture={onKeyDownCapture} role="presentation">
      <Composer
        accept={ATTACHMENT_ACCEPT}
        attachments={
          isReply && files.files.length > 0 ? (
            <DraftFiles files={files.files} onRemove={files.remove} />
          ) : undefined
        }
        audience={useAudience(conversation)}
        disabledReason={
          canReply ? undefined : "Reopen this conversation to reply."
        }
        hasAttachments={isReply && files.files.length > 0}
        inputRef={inputRef}
        isSuggesting={isSuggesting}
        label={isReply ? "Reply" : "Team note"}
        mode={draft.mode}
        onFiles={isReply ? files.add : undefined}
        onModeChange={write}
        onSend={async (message) => {
          const closesAfter =
            closesAfterRef.current && message.mode === "reply";
          await send(message);
          onSent();
          if (closesAfter) {
            onClose();
          }
        }}
        onSuggest={suggest}
        onValueChange={draft.setValue}
        recipientName={nameOf(conversation)}
        sendLabel={isReply ? "Reply" : undefined}
        sendOnEnter
        value={draft.value}
      />
    </div>
  );
}
