import { api } from "@reflet/backend/convex/_generated/api";
import { useConvex } from "convex/react";
import { useState } from "react";
import type {
  ConversationId,
  InboxMessage,
} from "@/features/inbox/lib/inbox-types";

/** What the server sends at once. A full page means there may be more. */
const PAGE_SIZE = 500;

/** The newest messages stay live. What came before is read once, on demand. */
export function useOlderMessages(
  conversationId: ConversationId,
  newest: readonly InboxMessage[]
) {
  const convex = useConvex();
  const [older, setOlder] = useState<InboxMessage[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [state, setState] = useState<"failed" | "idle" | "loading">("idle");
  const first = older[0] ?? newest[0];

  const loadMore = async () => {
    if (!first) {
      return;
    }
    setState("loading");
    try {
      const page = await convex.query(api.support.messages.list, {
        before: first.createdAt,
        conversationId,
      });
      setOlder((current) => [...page, ...current]);
      setIsComplete(page.length < PAGE_SIZE);
      setState("idle");
    } catch {
      setState("failed");
    }
  };

  return {
    hasMore: !isComplete && newest.length >= PAGE_SIZE,
    loadMore,
    messages: [...older, ...newest],
    state,
  };
}
