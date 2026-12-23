import { toast } from "@ctrl-ui/react/ui/toast";
import {
  GITHUB_FAILURE_TEXT,
  githubFailureOf,
} from "@reflet/backend/convex/integrations/github/github_failure";
import { convexErrorMessage } from "@/lib/convex-error-message";

export interface WebhookSetupError {
  /** The person can fix it by approving more on GitHub. */
  canReconnect: boolean;
  message: string;
}

/** GitHub did not agree to tell Reflet about new releases. */
export function toWebhookSetupError(error: unknown): WebhookSetupError {
  const failure = githubFailureOf(error);
  switch (failure) {
    case "access_lost": {
      return {
        canReconnect: true,
        message:
          "GitHub doesn’t let Reflet watch this repository yet. Reconnect, approve the new permissions, then turn this on again.",
      };
    }
    case "unknown": {
      return {
        canReconnect: false,
        message: convexErrorMessage(
          error,
          `GitHub didn’t accept the connection for new releases. ${GITHUB_FAILURE_TEXT.unknown}`
        ),
      };
    }
    default: {
      return { canReconnect: false, message: GITHUB_FAILURE_TEXT[failure] };
    }
  }
}

/** What GitHub refused, or else our own error, or else `fallback`. */
export function githubErrorMessage(error: unknown, fallback: string): string {
  const failure = githubFailureOf(error);
  return failure === "unknown"
    ? convexErrorMessage(error, fallback)
    : GITHUB_FAILURE_TEXT[failure];
}

/** Runs a change that has no place of its own for an error. True when it worked. */
export async function runOrToast(
  task: () => Promise<unknown>,
  failureMessage: string
): Promise<boolean> {
  try {
    await task();
    return true;
  } catch (error) {
    toast.error(githubErrorMessage(error, failureMessage));
    return false;
  }
}
