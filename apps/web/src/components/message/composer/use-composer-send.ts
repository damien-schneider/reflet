import { useState } from "react";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const whyItFailed = (error: unknown): string => {
  if (isRateLimitedError(error)) {
    return "That was a lot of messages in a short time. Your text is still here. Wait a few minutes, then try again.";
  }
  const reason = convexErrorMessage(error, "The message wasn’t sent.");
  return `${reason} Your text is still here, so you can try again.`;
};

interface UseComposerSendOptions {
  /**
   * Resolves once the message is stored. A rejection keeps the text, and so
   * does `false`: the message still waits for something, like a sign-in.
   */
  onSend: () => Promise<unknown>;
  onSent: () => void;
}

export function useComposerSend({ onSend, onSent }: UseComposerSendOptions) {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    if (isSending) {
      return;
    }
    setError(null);
    try {
      const answer = await withPending(setIsSending, onSend);
      if (answer !== false) {
        onSent();
      }
    } catch (sendError) {
      setError(whyItFailed(sendError));
    }
  };
  return { clearError: () => setError(null), error, isSending, send };
}
