import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface UseComposerSendOptions {
  /** Resolves once the message is stored. A rejection keeps the text. */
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
    setIsSending(true);
    setError(null);
    try {
      await onSend();
    } catch (sendError) {
      const reason = convexErrorMessage(sendError, "Couldn't send.");
      setError(`${reason} Your text is still here, so you can try again.`);
      setIsSending(false);
      return;
    }
    setIsSending(false);
    onSent();
  };
  return { clearError: () => setError(null), error, isSending, send };
}
