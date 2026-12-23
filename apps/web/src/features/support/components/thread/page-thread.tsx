"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportReplyEmail } from "@reflet/backend/convex/support/validators";
import type { ReactNode } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { JumpToEnd } from "@/features/support/components/thread/jump-to-end";
import type { SupportMessage } from "@/features/support/components/thread/message/message-content";
import type { ThreadTeam } from "@/features/support/components/thread/thread-messages";
import { ThreadMessages } from "@/features/support/components/thread/thread-messages";
import { ThreadReply } from "@/features/support/components/thread/thread-reply";
import { useFollowBottom } from "@/features/support/hooks/use-follow-bottom";
import type { ThreadAddress } from "@/features/support/hooks/use-thread";
import type { ConversationStatus } from "@/features/support/lib/conversation-status";
import {
  replyPlace,
  replyRecipient,
} from "@/features/support/lib/customer-words";

interface PageThreadProps {
  conversation: {
    organizationId: Id<"organizations">;
    replyEmail?: SupportReplyEmail;
    status: ConversationStatus;
  };
  /** After the last message: a linked idea, a setting. */
  footnote?: ReactNode;
  messages: readonly SupportMessage[] | undefined;
  team: ThreadTeam;
  thread: ThreadAddress;
}

const isOver = (status: ConversationStatus): boolean =>
  status === "resolved" || status === "closed";

/** A conversation that is the page itself. The reply field stays in reach. */
export function PageThread({
  conversation,
  footnote,
  messages,
  team,
  thread,
}: PageThreadProps) {
  const { hasNews, isAtEnd, scrollToEnd, viewportRef } = useFollowBottom(
    messages?.at(-1)?._id,
    { isPage: true }
  );
  return (
    <div className="flex flex-1 flex-col pt-10" ref={viewportRef}>
      <div className="flex flex-1 flex-col gap-6 pb-10">
        {messages ? (
          <ThreadMessages messages={messages} team={team} thread={thread} />
        ) : (
          <ListSkeleton label="Loading messages" rows={3} shape="message" />
        )}
        {footnote}
        <Text as="p" className="text-pretty" size="label" tone="muted">
          {isOver(conversation.status)
            ? `This conversation is ${conversation.status}. Write again to reopen it.`
            : replyPlace(conversation.replyEmail)}
        </Text>
      </div>
      <div
        className="bg-background sticky bottom-0 z-(--z-sticky) pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
        id="reply-dock"
      >
        <JumpToEnd
          hasNews={hasNews}
          isAtEnd={isAtEnd}
          onJump={() => scrollToEnd()}
        />
        <ThreadReply
          conversationId={thread.id}
          credential={thread.credential}
          isPage
          organizationId={conversation.organizationId}
          recipient={replyRecipient(messages ?? [], team.name)}
        />
      </div>
    </div>
  );
}
