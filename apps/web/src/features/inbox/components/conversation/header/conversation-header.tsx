"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CheckIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { PersonHover } from "@/components/person/person-hover";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";
import {
  contactLine,
  conversationName,
  conversationPerson,
} from "@/features/inbox/lib/person/conversation-person";
import { acceptsReplies } from "@/features/support/lib/conversation-status";
import { useSingleKey } from "@/hooks/use-single-key";

function WhoItIs({
  card,
  conversation,
}: {
  card: ReactNode;
  conversation: InboxConversation;
}) {
  const name = conversationName(conversation);
  const subject = conversation.subject?.trim();
  const contact = contactLine(conversation);
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <PersonAvatar person={conversationPerson(conversation)} size={32} />
      <div className="flex min-w-0 flex-col">
        <PersonHover card={card} name={name}>
          <Text
            as="span"
            className="min-w-0 truncate"
            size="heading-3"
            weight="semibold"
          >
            {name}
          </Text>
          <CaretDownIcon
            aria-hidden="true"
            className="text-muted-foreground size-3 shrink-0"
          />
        </PersonHover>
        <Text
          className="truncate"
          size="label"
          title={subject ? `${contact}, ${subject}` : contact}
          tone="muted"
        >
          {contact === name ? null : contact}
          {contact !== name && subject ? " · " : null}
          {subject}
        </Text>
      </div>
    </div>
  );
}

interface ConversationHeaderProps {
  assigneeMenu: ReactNode;
  card: ReactNode;
  conversation: InboxConversation;
  menu: ReactNode;
  onClose: () => void;
  onReopen: () => void;
}

export function ConversationHeader({
  assigneeMenu,
  card,
  conversation,
  menu,
  onClose,
  onReopen,
}: ConversationHeaderProps) {
  const isActive = acceptsReplies(conversation.status);
  const closeKey = useSingleKey("e");
  return (
    <header className="flex items-center gap-2 @md/detail:gap-3">
      <h2 className="sr-only">
        Conversation with {conversationName(conversation)}
      </h2>
      <WhoItIs card={card} conversation={conversation} />
      <div className="flex shrink-0 items-center gap-1">
        {assigneeMenu}
        {isActive ? (
          <Button
            aria-keyshortcuts={closeKey}
            aria-label="Close conversation"
            className="@md/detail:mx-1"
            onClick={onClose}
            size="sm"
            variant="surface"
          >
            <CheckIcon aria-hidden="true" />
            <span>
              Close
              <span className="hidden @md/detail:inline"> conversation</span>
            </span>
          </Button>
        ) : (
          <Button
            className="@md/detail:mx-1"
            onClick={onReopen}
            size="sm"
            variant="surface"
          >
            <ArrowCounterClockwiseIcon aria-hidden="true" />
            Reopen
          </Button>
        )}
        {menu}
      </div>
    </header>
  );
}
