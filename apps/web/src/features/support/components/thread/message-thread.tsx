"use client";

import type { ReactNode } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { JumpToEnd } from "@/features/support/components/thread/jump-to-end";
import type { SupportMessage } from "@/features/support/components/thread/message/message-content";
import type { ThreadTeam } from "@/features/support/components/thread/thread-messages";
import { ThreadMessages } from "@/features/support/components/thread/thread-messages";
import { useFollowBottom } from "@/features/support/hooks/use-follow-bottom";
import type { ThreadAddress } from "@/features/support/hooks/use-thread";

interface MessageThreadProps {
  composer: ReactNode;
  messages: readonly SupportMessage[] | undefined;
  team: ThreadTeam;
  thread: ThreadAddress;
}

/** A conversation in a panel, where only the messages scroll. */
export function MessageThread({
  composer,
  messages,
  team,
  thread,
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
        <ThreadMessages messages={messages} team={team} thread={thread} />
      ) : (
        <ListSkeleton label="Loading messages" rows={3} shape="message" />
      )}
    </ScrollPane>
  );
}
