import type { Doc } from "../../_generated/dataModel";

export type ConversationStatus = Doc<"supportConversations">["status"];

export const isClosedStatus = (status: ConversationStatus): boolean =>
  status === "resolved" || status === "closed";

/**
 * The fields every status change writes, so the closing date can never go
 * stale: set when the conversation closes, cleared when it opens again.
 */
export const statusFields = (
  conversation: Pick<Doc<"supportConversations">, "closedAt" | "status">,
  status: ConversationStatus,
  now: number
): Pick<Doc<"supportConversations">, "closedAt" | "status"> => {
  if (!isClosedStatus(status)) {
    return { closedAt: undefined, status };
  }
  return {
    closedAt: isClosedStatus(conversation.status) ? conversation.closedAt : now,
    status,
  };
};
