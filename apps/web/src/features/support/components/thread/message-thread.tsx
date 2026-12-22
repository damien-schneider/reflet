"use client";

import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportCredential } from "@reflet/backend/convex/support/access";
import type { ReactNode } from "react";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { MessageList } from "@/components/message/message-list";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { EmptyState } from "@/components/state/empty-state";
import { JumpToEnd } from "@/features/support/components/thread/jump-to-end";
import { CustomerMessage } from "@/features/support/components/thread/message/customer-message";
import type { SupportMessage } from "@/features/support/components/thread/message/message-content";
import { useReactions } from "@/features/support/components/thread/message/reactions";
import { useFollowBottom } from "@/features/support/hooks/use-follow-bottom";
import { authClient } from "@/lib/auth-client";

const ARRIVES =
  "animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none";

interface ThreadConversation {
  credential?: SupportCredential;
  id: Id<"supportConversations">;
}

function ThreadMessages({
  conversation,
  messages,
}: {
  conversation: ThreadConversation;
  messages: readonly SupportMessage[];
}) {
  const { data: session } = authClient.useSession();
  const { reactionsOf, toggle } = useReactions({
    conversationId: conversation.id,
    credential: conversation.credential,
  });
  const [openedWith] = useState(() => messages.at(-1)?.createdAt ?? 0);

  if (messages.length === 0) {
    return (
      <EmptyState
        className="flex-1"
        description="Send a message to start the conversation."
        title="No messages yet"
      />
    );
  }
  return (
    <MessageList
      items={messages.map((message) => ({
        id: message._id,
        message,
        sentAt: message.createdAt,
      }))}
      label="Messages"
    >
      {({ message }) => (
        <CustomerMessage
          className={message.createdAt > openedWith ? ARRIVES : undefined}
          message={message}
          onReact={
            session?.user ? (emoji) => toggle(message._id, emoji) : undefined
          }
          reactions={reactionsOf(message._id)}
        />
      )}
    </MessageList>
  );
}

interface MessageThreadProps {
  composer: ReactNode;
  conversation: ThreadConversation;
  messages: readonly SupportMessage[] | undefined;
}

/** The customer's side of a conversation. The team's is in the inbox. */
export function MessageThread({
  composer,
  conversation,
  messages,
}: MessageThreadProps) {
  const { hasNews, isAtEnd, scrollToEnd, viewportRef } = useFollowBottom(
    messages?.at(-1)?._id
  );
  return (
    <ScrollPane
      contentClassName="mx-auto w-full max-w-180 px-4 pt-6 pb-10"
      footer={
        <div className="mx-auto w-full max-w-180 px-4 pt-2 pb-4">
          <JumpToEnd
            hasNews={hasNews}
            isAtEnd={isAtEnd}
            onJump={() => scrollToEnd()}
          />
          {composer}
        </div>
      }
      isOnCard
      viewportRef={viewportRef}
    >
      {messages ? (
        <ThreadMessages conversation={conversation} messages={messages} />
      ) : (
        <ListSkeleton label="Loading messages" rows={3} shape="message" />
      )}
    </ScrollPane>
  );
}
