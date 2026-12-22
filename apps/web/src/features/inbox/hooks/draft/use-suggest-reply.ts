import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useAction } from "convex/react";
import { useState } from "react";
import { useReplaceReply } from "@/features/inbox/hooks/draft/use-replace-reply";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** Puts a suggestion in the draft. Nothing is sent. */
export function useSuggestReply(
  conversationId: ConversationId,
  onReady: () => void
) {
  const suggestReply = useAction(api.support.suggestions.actions.suggestReply);
  const replaceReply = useReplaceReply(conversationId);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const suggest = async () => {
    try {
      const { text } = await withPending(setIsSuggesting, () =>
        suggestReply({ conversationId })
      );
      replaceReply(text);
      onReady();
    } catch (error) {
      toast.error(
        isRateLimitedError(error)
          ? "That was a lot of suggestions in a short time. Try again in a few minutes."
          : convexErrorMessage(error, "Couldn't suggest a reply. Try again.")
      );
    }
  };

  return { isSuggesting, suggest };
}
