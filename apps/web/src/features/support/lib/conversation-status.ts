const CONVERSATION_STATUSES = [
  "open",
  "awaiting_reply",
  "resolved",
  "closed",
] as const;

export type ConversationStatus = (typeof CONVERSATION_STATUSES)[number];

export const isConversationEditable = (status: ConversationStatus): boolean =>
  status !== "closed" && status !== "resolved";

/** A closed conversation takes no reply: a new message starts another one. */
export const acceptsReplies = (status: string): boolean =>
  CONVERSATION_STATUSES.some(
    (known) => known === status && isConversationEditable(known)
  );
