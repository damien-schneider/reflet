import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { SupportCredential } from "@reflet/backend/convex/support/access";
import { useMutation, useQuery } from "convex/react";
import { useEffect } from "react";

export interface ThreadAddress {
  /** How a customer without an account proves the conversation is theirs. */
  credential?: SupportCredential;
  id: Id<"supportConversations">;
}

/** One conversation from the customer's side. Looking at it reads it. */
export function useThread({ credential, id }: ThreadAddress) {
  const conversation = useQuery(api.support.conversations.get, {
    credential,
    id,
  });
  const messages = useQuery(api.support.messages.list, {
    conversationId: id,
    credential,
  });
  const markAsRead = useMutation(api.support.messages.markAsRead);
  const hasNews = messages?.some(
    ({ isRead, senderType }) => !isRead && senderType === "admin"
  );

  useEffect(() => {
    if (hasNews) {
      markAsRead({ conversationId: id, credential }).catch(() => {
        // The dot stays, which is true: nobody could be told it was read.
      });
    }
  }, [credential, hasNews, id, markAsRead]);

  return { conversation, messages };
}
