import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";

const SEND_FAILED_MESSAGE =
  "Message not sent. Check your connection and try again.";
const RATE_LIMITED_MESSAGE =
  "You’ve sent a lot of messages in a short time. Wait a few minutes, then try again.";

/** Why a support message didn't go out, in words the sender can act on. */
export const sendFailureMessage = (error: unknown): string =>
  isRateLimitedError(error)
    ? RATE_LIMITED_MESSAGE
    : convexErrorMessage(error, SEND_FAILED_MESSAGE);
