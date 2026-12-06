import {
  convexErrorMessage,
  isRateLimitedError,
} from "@/lib/convex-error-message";

export const FEEDBACK_SENT_MESSAGE = "Thanks, your feedback was sent.";

/** A visitor's post waits for the team to publish it, so the board does not show it yet. */
export const FEEDBACK_AWAITING_PUBLICATION_MESSAGE =
  "It appears on the board once the team publishes it.";

export const feedbackSubmissionErrorMessage = (error: unknown): string =>
  isRateLimitedError(error)
    ? "You’ve sent a lot of feedback in a short time. Wait a minute, then try again."
    : convexErrorMessage(
        error,
        "Couldn’t send your feedback. Check your connection and try again."
      );
