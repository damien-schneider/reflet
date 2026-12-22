"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { ArrowLeftIcon, PencilSimpleLineIcon } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { EmptyState } from "@/components/state/empty-state";
import type { SupportTeam } from "@/features/support/components/desk/contact-form";
import { ContactForm } from "@/features/support/components/desk/contact-form";
import { ConversationRows } from "@/features/support/components/desk/conversation-rows";
import { MessageThread } from "@/features/support/components/thread/message-thread";
import { ThreadReply } from "@/features/support/components/thread/thread-reply";
import type { CustomerConversation } from "@/features/support/hooks/use-customer-conversations";
import { useCustomerConversations } from "@/features/support/hooks/use-customer-conversations";
import type { ThreadAddress } from "@/features/support/hooks/use-thread";
import { useThread } from "@/features/support/hooks/use-thread";
import {
  conversationTitle,
  replyRecipient,
} from "@/features/support/lib/customer-words";

type ConversationId = Id<"supportConversations">;

function DeskThread({
  onBack,
  team,
  thread,
}: {
  onBack: () => void;
  team: SupportTeam;
  thread: ThreadAddress;
}) {
  const { conversation, messages } = useThread(thread);
  const teamName = `${team.name} support`;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-line flex items-center gap-2 border-b px-2 py-2">
        <Button
          aria-label="All conversations"
          iconOnly
          onClick={onBack}
          size="sm"
          variant="ghost"
        >
          <ArrowLeftIcon aria-hidden="true" />
        </Button>
        {conversation ? (
          <Heading className="min-w-0 truncate" level={2} size="heading-4">
            {conversationTitle(conversation, messages?.at(0)?.body)}
          </Heading>
        ) : null}
      </div>
      {conversation === null ? (
        <EmptyState
          className="flex-1"
          description="It was removed, or you no longer have access to it."
          title="Conversation unavailable"
        />
      ) : (
        <MessageThread
          composer={
            conversation ? (
              <ThreadReply
                conversationId={thread.id}
                credential={thread.credential}
                organizationId={conversation.organizationId}
                recipient={replyRecipient(messages ?? [], teamName)}
              />
            ) : null
          }
          messages={messages}
          team={{ name: teamName }}
          thread={thread}
        />
      )}
    </div>
  );
}

interface DeskHomeProps {
  account: string | undefined;
  conversations: readonly CustomerConversation[];
  onOpen: (id: ConversationId) => void;
  team: SupportTeam;
}

function DeskHome({ account, conversations, onOpen, team }: DeskHomeProps) {
  const [isWriting, setIsWriting] = useState(false);
  const hasHistory = conversations.length > 0;
  if (isWriting || !hasHistory) {
    return (
      <div className="flex flex-col gap-4">
        {hasHistory ? (
          <Button
            className="-ms-2.5 self-start"
            onClick={() => setIsWriting(false)}
            variant="quiet"
          >
            <ArrowLeftIcon aria-hidden="true" />
            All conversations
          </Button>
        ) : null}
        <ContactForm account={account} onStarted={onOpen} team={team} />
      </div>
    );
  }
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <Heading level={2} size="heading-4">
          Your conversations
        </Heading>
        <Button onClick={() => setIsWriting(true)} variant="surface">
          <PencilSimpleLineIcon aria-hidden="true" />
          New message
        </Button>
      </div>
      <ConversationRows
        conversations={conversations}
        target={{ onOpen }}
        teamName={team.name}
      />
    </section>
  );
}

interface SupportDeskProps {
  /** The address replies go to, once it is known. */
  account: string | undefined;
  team: SupportTeam;
}

/** A team's support inside a panel, for somebody who is signed in. */
export function SupportDesk({ account, team }: SupportDeskProps) {
  const { conversations, credential } = useCustomerConversations(team);
  const [openId, setOpenId] = useState<ConversationId | null>(null);
  if (openId) {
    return (
      <DeskThread
        onBack={() => setOpenId(null)}
        team={team}
        thread={{ credential, id: openId }}
      />
    );
  }
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      {conversations ? (
        <DeskHome
          account={account}
          conversations={conversations}
          onOpen={setOpenId}
          team={team}
        />
      ) : (
        <ListSkeleton
          label="Loading your conversations"
          rows={3}
          shape="message"
        />
      )}
    </div>
  );
}
