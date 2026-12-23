"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import { MessageList } from "@/components/message/message-list";
import { EmptyState } from "@/components/state/empty-state";
import { CustomerMessage } from "@/features/support/components/thread/message/customer-message";
import type { SupportMessage } from "@/features/support/components/thread/message/message-content";
import { useReactions } from "@/features/support/components/thread/message/reactions";
import type { ThreadAddress } from "@/features/support/hooks/use-thread";
import { authClient } from "@/lib/auth-client";

const ARRIVES =
  "animate-in fade-in slide-in-from-bottom-1 duration-200 motion-reduce:animate-none";

/** Who answers: people trust a team by its name, and then the person. */
export interface ThreadTeam {
  /** Opens from the mark and the name. */
  card?: ReactNode;
  mark?: ReactNode;
  name: string;
}

interface ThreadMessagesProps {
  messages: readonly SupportMessage[];
  team: ThreadTeam;
  thread: ThreadAddress;
}

export function ThreadMessages({
  messages,
  team,
  thread,
}: ThreadMessagesProps) {
  const { data: session } = authClient.useSession();
  const { reactionsOf, toggle } = useReactions({
    conversationId: thread.id,
    credential: thread.credential,
  });
  const [openedWith] = useState(() => messages.at(-1)?.createdAt ?? 0);

  if (messages.length === 0) {
    return (
      <EmptyState
        description="Send a message to start the conversation."
        icon={<ProductIcon name="inbox" />}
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
          team={team}
        />
      )}
    </MessageList>
  );
}
