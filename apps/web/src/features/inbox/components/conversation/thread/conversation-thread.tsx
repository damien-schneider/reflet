"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useState } from "react";
import { MessageEvent } from "@/components/message/message-event";
import { MessageList } from "@/components/message/message-list";
import { ThreadMessage } from "@/features/inbox/components/conversation/thread/thread-message";
import { ThreadNote } from "@/features/inbox/components/conversation/thread/thread-note";
import { useOlderMessages } from "@/features/inbox/hooks/use-older-messages";
import type {
  InboxConversation,
  InboxMessage,
  InboxNote,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";
import {
  conversationName,
  shortName,
} from "@/features/inbox/lib/person/conversation-person";
import type { RequestSource } from "@/features/inbox/lib/request/request-draft";
import type { ThreadItem } from "@/features/inbox/lib/thread/thread-items";
import {
  lastReplyId,
  threadItems,
} from "@/features/inbox/lib/thread/thread-items";
import { useReactions } from "@/features/support/components/thread/message/reactions";

const ARRIVES =
  "animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none";

function EarlierMessages({
  loadMore,
  state,
}: Pick<ReturnType<typeof useOlderMessages>, "loadMore" | "state">) {
  return (
    <div className="flex flex-col items-center gap-1 pb-6">
      <Button
        disabled={state === "loading"}
        focusableWhenDisabled
        onClick={loadMore}
        size="sm"
        variant="quiet"
      >
        {state === "loading" ? "Loading…" : "Show earlier messages"}
      </Button>
      {state === "failed" ? (
        <Text role="alert" size="label" tone="danger">
          Couldn’t load the older messages. Try again.
        </Text>
      ) : null}
    </div>
  );
}

interface ConversationThreadProps {
  card: ReactNode;
  conversation: InboxConversation;
  /** The newest ones, live. */
  messages: readonly InboxMessage[];
  notes: readonly InboxNote[];
  onFixAddress?: () => void;
  onMakeRequest?: (source: RequestSource) => void;
  organization: InboxTeam["organization"];
}

/** What was said, what the team noted and what happened, oldest first. */
export function ConversationThread({
  card,
  conversation,
  messages: newest,
  notes,
  onFixAddress,
  onMakeRequest,
  organization,
}: ConversationThreadProps) {
  const older = useOlderMessages(conversation._id, newest);
  const reactions = useReactions({ conversationId: conversation._id });
  const items = threadItems(conversation, older.messages, notes);
  const [openedWith] = useState(() => items.at(-1)?.sentAt ?? 0);
  const newestReply = lastReplyId(newest);

  const renderItem = (item: ThreadItem) => {
    const className = item.sentAt > openedWith ? ARRIVES : undefined;
    if (item.kind === "email-asked") {
      return (
        <MessageEvent icon={<EnvelopeSimpleIcon aria-hidden="true" />}>
          The widget asked for an email to send replies to. No answer yet.
        </MessageEvent>
      );
    }
    if (item.kind === "note") {
      return (
        <ThreadNote
          className={className}
          conversationId={conversation._id}
          hiddenFrom={shortName(conversation)}
          note={item.note}
        />
      );
    }
    const { _id: messageId } = item.message;
    return (
      <ThreadMessage
        card={card}
        className={className}
        conversation={conversation}
        isLastReply={messageId === newestReply}
        message={item.message}
        onFixAddress={onFixAddress}
        onMakeRequest={
          onMakeRequest &&
          (({ body }) => onMakeRequest({ body, subject: conversation.subject }))
        }
        onReact={(emoji) => reactions.toggle(messageId, emoji)}
        page={item.page}
        reactions={reactions.reactionsOf(messageId)}
        teamIdentity={{
          avatarUrl: organization.logo,
          name: `${organization.name} support`,
        }}
      />
    );
  };

  return (
    <>
      {older.hasMore ? <EarlierMessages {...older} /> : null}
      <MessageList
        items={items}
        label={`Conversation with ${conversationName(conversation)}`}
      >
        {renderItem}
      </MessageList>
    </>
  );
}
