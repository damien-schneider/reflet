"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { PersonProfilePane } from "@/features/inbox/components/person/person-profile-pane";
import type {
  ConversationId,
  InboxTeam,
} from "@/features/inbox/lib/inbox-types";

interface InboxProfileProps {
  conversationId: ConversationId;
  hrefForConversation: (id: ConversationId) => string;
  onClose: () => void;
  organization: InboxTeam["organization"];
}

/** The pane beside the open conversation. */
export function InboxProfile({
  conversationId,
  hrefForConversation,
  onClose,
  organization,
}: InboxProfileProps) {
  const conversation = useQuery(api.support.conversations.get, {
    id: conversationId,
  });
  return conversation ? (
    <PersonProfilePane
      conversation={conversation}
      hrefForConversation={hrefForConversation}
      onClose={onClose}
      organizationId={organization._id}
      orgSlug={organization.slug}
    />
  ) : null;
}
