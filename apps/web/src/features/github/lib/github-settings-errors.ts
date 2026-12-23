import { toast } from "@ctrl-ui/react/ui/toast";
import type { GithubFailure } from "@reflet/backend/convex/integrations/github/github_failure";
import { githubFailureOf } from "@reflet/backend/convex/integrations/github/github_failure";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Why GitHub refused, and what to do about it. After "The last sync failed." */
export const GITHUB_FAILURE_TEXT: Record<GithubFailure, string> = {
  access_lost:
    "GitHub no longer lets Reflet into this repository. Connect it again.",
  busy: "Reflet asked GitHub for too much at once. Try again in an hour.",
  local_address:
    "GitHub can’t reach a local address. Turn this on in your deployed workspace, or use a tunnel.",
  unavailable: "GitHub has a problem of its own. Try again in a few minutes.",
  unknown: "Try again, and connect GitHub again if it keeps failing.",
};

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

/** Runs a change that has no place of its own for an error. True when it worked. */
export async function runOrToast(
  task: () => Promise<unknown>,
  failureMessage: string
): Promise<boolean> {
  try {
    await task();
    return true;
  } catch (error) {
    const failure = githubFailureOf(error);
    toast.error(
      failure === "unknown"
        ? convexErrorMessage(error, failureMessage)
        : GITHUB_FAILURE_TEXT[failure]
    );
    return false;
  }
}
