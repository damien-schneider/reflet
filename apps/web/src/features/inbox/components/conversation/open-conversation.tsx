"use client";

import type { ReactNode, Ref } from "react";
import { useState } from "react";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import type { ConversationDialog } from "@/features/inbox/components/conversation/conversation-dialogs";
import { ConversationDialogs } from "@/features/inbox/components/conversation/conversation-dialogs";
import { ConversationTop } from "@/features/inbox/components/conversation/header/conversation-top";
import { ReplyComposer } from "@/features/inbox/components/conversation/reply/reply-composer";
import { ConversationThread } from "@/features/inbox/components/conversation/thread/conversation-thread";
import { ConversationPersonCard } from "@/features/inbox/components/person/conversation-person-card";
import { useReplaceReply } from "@/features/inbox/hooks/draft/use-replace-reply";
import type { ReplyDraft } from "@/features/inbox/hooks/draft/use-reply-draft";
import { useReplyDraft } from "@/features/inbox/hooks/draft/use-reply-draft";
import type { ConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import { useReadReceipt } from "@/features/inbox/hooks/use-read-receipt";
import type {
  InboxConversation,
  InboxMessage,
  InboxNote,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";
import type { RequestSource } from "@/features/inbox/lib/request/request-draft";
import { JumpToEnd } from "@/features/support/components/thread/jump-to-end";
import { useFollowBottom } from "@/features/support/hooks/use-follow-bottom";
import { acceptsReplies } from "@/features/support/lib/conversation-status";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

const COLUMN = "mx-auto w-full max-w-180 px-4 @3xl/detail:px-0";

/** The newest thing the customer said is what a request is made from. */
const latestWords = (
  { subject }: InboxConversation,
  messages: readonly InboxMessage[]
): RequestSource => ({
  body:
    messages.findLast(
      ({ body, senderType }) => senderType === "user" && body !== ""
    )?.body ?? "",
  subject,
});

/** Offered while the request they asked about has shipped. */
function useNewsDraft(
  { _id, linkedRequest, status }: InboxConversation,
  draft: ReplyDraft,
  orgName: string
) {
  const { replace } = useReplaceReply(_id);
  return linkedRequest && acceptsReplies(status)
    ? () => {
        replace(
          `Good news: “${linkedRequest.title}” is live in ${orgName}. Thanks for telling us about it.`
        );
        draft.setMode("reply");
      }
    : undefined;
}

interface ConversationFrameProps {
  children: ReactNode;
  composer: ReactNode;
  top: ReactNode;
  viewportRef: Ref<HTMLDivElement>;
}

/** The top and the composer stay. Only the thread between them scrolls. */
function ConversationFrame({
  children,
  composer,
  top,
  viewportRef,
}: ConversationFrameProps) {
  return (
    <>
      <div className={`${COLUMN} pt-3 pb-4 md:pt-5.5`}>{top}</div>
      <ScrollPane
        contentClassName={`${COLUMN} pt-4 pb-10`}
        footer={
          <div className={`${COLUMN} pb-4`} id="reply-dock">
            {composer}
          </div>
        }
        viewportRef={viewportRef}
      >
        {children}
      </ScrollPane>
    </>
  );
}

export interface OpenConversationProps {
  actions: ConversationActions;
  conversation: InboxConversation;
  messages: readonly InboxMessage[];
  notes: readonly InboxNote[];
  onOpenProfile: () => void;
  profileHref: string;
  team: InboxTeam;
}

function useConversation({
  actions,
  conversation,
  messages,
  notes,
}: OpenConversationProps) {
  const [dialog, setDialog] = useState<ConversationDialog | null>(null);
  const isActive = acceptsReplies(conversation.status);
  useReadReceipt(
    conversation._id,
    messages.some(({ isRead, senderType }) => !isRead && senderType === "user")
  );
  useKeyboardShortcuts(
    { e: () => actions.close(conversation) },
    { enabled: isActive }
  );
  useKeyboardShortcuts({ u: () => actions.markUnread(conversation._id) });

  return {
    ...useFollowBottom([messages.at(-1)?._id, notes.at(-1)?._id].join(":")),
    dialog,
    draft: useReplyDraft(conversation._id),
    /** An account keeps its own address. Only a guest's can be mistyped. */
    fixAddress: conversation.guestId
      ? () => setDialog({ kind: "contact" })
      : undefined,
    requestFrom: (source: RequestSource) =>
      setDialog({ kind: "request", source }),
    setDialog,
  };
}

/** Mount one per conversation (`key`), once its messages are here. */
export function OpenConversation(props: OpenConversationProps) {
  const { actions, conversation, messages, notes, team } = props;
  const { organization } = team;
  const view = useConversation(props);
  const card = (
    <ConversationPersonCard
      conversation={conversation}
      organizationId={organization._id}
      profileHref={props.profileHref}
    />
  );
  return (
    <ConversationFrame
      composer={
        <>
          <JumpToEnd {...view} onJump={() => view.scrollToEnd()} />
          <ReplyComposer
            conversation={conversation}
            draft={view.draft}
            onClose={() => actions.close(conversation)}
            onSent={() => view.scrollToEnd("instant")}
            organizationId={organization._id}
          />
        </>
      }
      top={
        <ConversationTop
          actions={actions}
          card={card}
          conversation={conversation}
          menu={{
            onChangeEmail: view.fixAddress,
            onLinkRequest: () =>
              view.requestFrom(latestWords(conversation, messages)),
            onOpenProfile: props.onOpenProfile,
          }}
          onTellThem={useNewsDraft(conversation, view.draft, organization.name)}
          team={team}
        />
      }
      viewportRef={view.viewportRef}
    >
      <ConversationThread
        card={card}
        conversation={conversation}
        messages={messages}
        notes={notes}
        onFixAddress={view.fixAddress}
        onMakeRequest={
          conversation.linkedRequest ? undefined : view.requestFrom
        }
        organization={organization}
      />
      <ConversationDialogs
        conversation={conversation}
        dialog={view.dialog}
        onClose={() => view.setDialog(null)}
        organizationId={organization._id}
      />
    </ConversationFrame>
  );
}
