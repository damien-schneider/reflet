"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { MissingItem } from "@/components/state/missing-item";
import { ConversationSkeleton } from "@/features/inbox/components/conversation/conversation-skeleton";
import type { OpenConversationProps } from "@/features/inbox/components/conversation/open-conversation";
import { OpenConversation } from "@/features/inbox/components/conversation/open-conversation";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";

/** The link points at nothing: deleted, or from another workspace. */
export function ConversationGone({ onLeave }: { onLeave: () => void }) {
  return (
    <MissingItem
      action={
        <Button onClick={onLeave} variant="surface">
          Show the inbox
        </Button>
      }
      thing="conversation"
    />
  );
}

interface ConversationPaneProps
  extends Omit<OpenConversationProps, "conversation" | "messages" | "notes"> {
  conversationId: ConversationId;
  onLeave: () => void;
}

export function ConversationPane({
  conversationId,
  onLeave,
  ...open
}: ConversationPaneProps) {
  const conversation = useQuery(api.support.conversations.get, {
    id: conversationId,
  });
  const messages = useQuery(api.support.messages.list, { conversationId });
  const notes = useQuery(api.support.notes.queries.list, { conversationId });

  if (conversation === null) {
    return <ConversationGone onLeave={onLeave} />;
  }
  if (!(conversation && messages && notes)) {
    return <ConversationSkeleton />;
  }
  return (
    <OpenConversation
      {...open}
      conversation={conversation}
      key={conversation._id}
      messages={messages}
      notes={notes}
    />
  );
}
