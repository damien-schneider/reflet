import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useAtomValue } from "jotai";
import { useEffect } from "react";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import { heldUnreadAtom } from "@/store/inbox-drafts";

const READING_MS = 1000;

const isLookedAt = (): boolean =>
  document.visibilityState === "visible" && document.hasFocus();

/**
 * Read means somebody had it on their screen for a second. A tab in the
 * background, or a conversation you marked as unread, stays unread.
 */
export function useReadReceipt(
  conversationId: ConversationId,
  hasUnread: boolean
) {
  const markAsRead = useMutation(api.support.messages.markAsRead);
  const isHeld = useAtomValue(heldUnreadAtom) === conversationId;
  const shouldRead = hasUnread && !isHeld;

  useEffect(() => {
    if (!shouldRead) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watch = () => {
      clearTimeout(timer);
      if (isLookedAt()) {
        timer = setTimeout(() => {
          // A failure leaves it unread, which is the safe side.
          markAsRead({ conversationId }).catch(() => undefined);
        }, READING_MS);
      }
    };
    watch();
    window.addEventListener("focus", watch);
    window.addEventListener("blur", watch);
    document.addEventListener("visibilitychange", watch);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", watch);
      window.removeEventListener("blur", watch);
      document.removeEventListener("visibilitychange", watch);
    };
  }, [conversationId, markAsRead, shouldRead]);
}
