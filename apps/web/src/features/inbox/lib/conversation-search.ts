import type { ConversationPersonSource } from "@/features/inbox/lib/person/conversation-person";
import {
  conversationEmail,
  conversationName,
} from "@/features/inbox/lib/person/conversation-person";

interface SearchableConversation extends ConversationPersonSource {
  lastMessagePreview?: string;
  subject?: string;
}

/** Every word has to be somewhere in the row. */
export function matchesConversationSearch(
  conversation: SearchableConversation,
  query: string
): boolean {
  const haystack = [
    conversation.subject,
    conversationName(conversation),
    conversationEmail(conversation),
    conversation.visitor?.pageUrl,
    conversation.lastMessagePreview,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return query
    .toLowerCase()
    .split(" ")
    .every((word) => haystack.includes(word));
}
