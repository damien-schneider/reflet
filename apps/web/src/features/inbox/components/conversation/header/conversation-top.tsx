"use client";

import type { ReactNode } from "react";
import { AssigneeMenu } from "@/features/inbox/components/conversation/header/assignee-menu";
import { ConversationHeader } from "@/features/inbox/components/conversation/header/conversation-header";
import type { ConversationMenuActions } from "@/features/inbox/components/conversation/header/conversation-menu";
import { ConversationMenu } from "@/features/inbox/components/conversation/header/conversation-menu";
import { LinkedRequest } from "@/features/inbox/components/request/linked-request";
import type { ConversationActions } from "@/features/inbox/hooks/use-conversation-actions";
import { useRequestLink } from "@/features/inbox/hooks/use-request-link";
import type {
  InboxConversation,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";
import {
  conversationEmail,
  shortName,
} from "@/features/inbox/lib/person/conversation-person";

interface ConversationTopProps {
  actions: ConversationActions;
  card: ReactNode;
  conversation: InboxConversation;
  menu: Pick<
    ConversationMenuActions,
    "onChangeEmail" | "onLinkRequest" | "onOpenProfile"
  >;
  onTellThem?: () => void;
  team: InboxTeam;
}

/** Stays in place while the thread scrolls: who, whose, and about what. */
export function ConversationTop({
  actions,
  card,
  conversation,
  menu,
  onTellThem,
  team,
}: ConversationTopProps) {
  const { unlink } = useRequestLink(conversation);
  const { _id: id, linkedRequest } = conversation;
  return (
    <div className="flex flex-col gap-4">
      <ConversationHeader
        assigneeMenu={
          <AssigneeMenu
            assignedTo={conversation.assignedTo}
            members={team.members}
            onAssign={(memberId) => actions.assign(id, memberId)}
            viewerId={team.viewerId}
          />
        }
        card={card}
        conversation={conversation}
        menu={
          <ConversationMenu
            {...menu}
            hasEmail={conversationEmail(conversation) !== null}
            onCopyLink={() => actions.copyLink(id)}
            onMarkUnread={() => actions.markUnread(id)}
            onUnlinkRequest={linkedRequest ? unlink : undefined}
          />
        }
        onClose={() => actions.close(conversation)}
        onReopen={() => actions.reopen(conversation)}
      />
      {linkedRequest ? (
        <LinkedRequest
          name={shortName(conversation)}
          onTellThem={onTellThem}
          orgSlug={team.organization.slug}
          request={linkedRequest}
        />
      ) : null}
    </div>
  );
}
