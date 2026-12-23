import { toast } from "@ctrl-ui/react/ui/toast";
import { useState } from "react";
import type { ComposerMode } from "@/components/message/composer/composer-copy";
import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

const TOO_MANY = "That was a lot of messages in a short time.";

const whyItFailed = (error: unknown): string => {
  if (isRateLimitedError(error)) {
    return `${TOO_MANY} Your text is still here. Wait a few minutes, then try again.`;
  }
  const reason = convexErrorMessage(error, "The message wasn’t sent.");
  return `${reason} Your text is still here, so you can try again.`;
};

/** For people who went on with something else, so it says what failed. */
const whatFailed = (error: unknown, mode: ComposerMode): string => {
  const what =
    mode === "note"
      ? "Your note wasn’t added. It is kept as a draft."
      : "Your message wasn’t sent. It is kept as a draft.";
  const reason = isRateLimitedError(error)
    ? TOO_MANY
    : convexErrorMessage(error, "");
  return reason ? `${what} ${reason}` : what;
};

interface UseComposerSendOptions {
  /** Whether the draft that was sent is what people still look at. */
  isOpen: () => boolean;
  mode: ComposerMode;
  /**
   * Resolves once the message is stored. A rejection keeps the text, and so
   * does `false`: the message still waits for something, like a sign-in.
   */
  onSend: () => Promise<unknown>;
  onSent: () => void;
}

export function useComposerSend({
  isOpen,
  mode,
  onSend,
  onSent,
}: UseComposerSendOptions) {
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
      if (isOpen()) {
        setError(whyItFailed(sendError));
      } else {
        toast.error(whatFailed(sendError, mode));
      }
    }
  };
  return { clearError: () => setError(null), error, isSending, send };
}
