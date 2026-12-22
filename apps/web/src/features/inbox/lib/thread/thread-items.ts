import type {
  InboxConversation,
  InboxMessage,
  InboxNote,
} from "@/features/inbox/lib/inbox-types";
import { pageLabel } from "@/features/inbox/lib/person/conversation-person";

export type ThreadItem = { id: string; sentAt: number } & (
  | { kind: "email-asked" }
  | { kind: "message"; message: InboxMessage; page: string | null }
  | { kind: "note"; note: InboxNote }
);

/** The page is news only when they moved on since their last message. */
const messageItems = (messages: readonly InboxMessage[]): ThreadItem[] => {
  let lastPage: string | null = null;
  return messages.map((message) => {
    const page = pageLabel(message.pageUrl);
    const isNews = page !== null && page !== lastPage;
    lastPage = page ?? lastPage;
    return {
      id: message._id,
      kind: "message",
      message,
      page: isNews ? page : null,
      sentAt: message.createdAt,
    };
  });
};

/** The widget asks right after the first message, so the line goes there. */
const askedForEmail = (
  conversation: Pick<InboxConversation, "guestEmail" | "user" | "visitor">,
  messages: readonly InboxMessage[]
): ThreadItem[] => {
  const first = messages.find((message) => message.senderType === "user");
  const isAnonymousChat =
    conversation.visitor !== undefined &&
    !(conversation.guestEmail || conversation.user?.email);
  return first && isAnonymousChat
    ? [{ id: "email-asked", kind: "email-asked", sentAt: first.createdAt }]
    : [];
};

/** Messages, the team's notes and what happened, oldest first. */
export const threadItems = (
  conversation: Pick<InboxConversation, "guestEmail" | "user" | "visitor">,
  messages: readonly InboxMessage[],
  notes: readonly InboxNote[]
): ThreadItem[] =>
  [
    ...messageItems(messages),
    ...askedForEmail(conversation, messages),
    ...notes.map(
      (note): ThreadItem => ({
        id: note._id,
        kind: "note",
        note,
        sentAt: note.createdAt,
      })
    ),
  ].toSorted((a, b) => a.sentAt - b.sentAt);

/** Only the newest reply says how it went. Older ones speak up on failure. */
export const lastReplyId = (
  messages: readonly InboxMessage[]
): string | undefined =>
  messages.findLast((message) => message.senderType === "admin")?._id;
