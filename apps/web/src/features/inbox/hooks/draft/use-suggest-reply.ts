import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useAction } from "convex/react";
import { useSetAtom } from "jotai";
import type { RefObject } from "react";
import { useState } from "react";
import { useReplaceReply } from "@/features/inbox/hooks/draft/use-replace-reply";
import type { ConversationId } from "@/features/inbox/lib/inbox-types";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";
import { awaitReplyAtom } from "@/store/inbox-drafts";

/** They wait for it: nothing else has the cursor, and the button is there. */
const isStillAt = (button: Element | null): boolean => {
  const { activeElement, body } = document;
  return (
    button?.isConnected === true &&
    (activeElement === button || activeElement === body)
  );
};

interface SuggestReplyOptions {
  conversationId: ConversationId;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  /** Who it is for: "Sofia". */
  name: string;
  /** Resolves once their own reply is not on its way any more. */
  whenSettled: () => Promise<unknown>;
}

/**
 * Puts a suggestion in the draft. Nothing is sent. It takes seconds, so it
 * never replaces words or takes the cursor from somebody who went on.
 */
export function useSuggestReply({
  conversationId,
  inputRef,
  name,
  whenSettled,
}: SuggestReplyOptions) {
  const suggestReply = useAction(api.support.suggestions.actions.suggestReply);
  const awaitReply = useSetAtom(awaitReplyAtom);
  const { fill, replace } = useReplaceReply(conversationId);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const offer = (text: string) => {
    const use = () => {
      replace(text);
      inputRef.current?.focus();
    };
    toast(`The suggested reply to ${name} is ready`, {
      actionProps: { children: "Use it", onClick: use },
    });
  };

  const suggest = async () => {
    // Safari gives a pressed button no focus: then this is the page.
    const button = document.activeElement;
    awaitReply(conversationId);
    try {
      const { text } = await withPending(setIsSuggesting, () =>
        suggestReply({ conversationId })
      );
      if (!fill(text)) {
        await whenSettled();
        offer(text);
      } else if (isStillAt(button)) {
        inputRef.current?.focus();
      }
    } catch (error) {
      toast.error(
        isRateLimitedError(error)
          ? "That was a lot of suggestions in a short time. Try again in a few minutes."
          : convexErrorMessage(error, "Couldn’t suggest a reply. Try again.")
      );
    }
  };

  return { isSuggesting, suggest };
}
