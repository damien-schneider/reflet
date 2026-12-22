import { toast } from "@ctrl-ui/react/ui/toast";
import { convexErrorMessage } from "@/lib/convex-error-message";

export interface WebhookSetupError {
  /** The person can fix it by approving more on GitHub. */
  canReconnect: boolean;
  message: string;
}

const PERMISSION_DENIED_PATTERN = /forbidden|resource not accessible|\b403\b/i;
const LOCALHOST_PATTERN = /localhost|not reachable over the public internet/i;

export function toWebhookSetupError(error: unknown): WebhookSetupError {
  const detail = error instanceof Error ? error.message : "";
  if (PERMISSION_DENIED_PATTERN.test(detail)) {
    return {
      canReconnect: true,
      message:
        "GitHub doesn’t let Reflet watch this repository yet. Reconnect, approve the new permissions, then turn this on again.",
    };
  }
  if (LOCALHOST_PATTERN.test(detail)) {
    return {
      canReconnect: false,
      message:
        "GitHub can’t reach a local address. Turn this on in your deployed workspace, or use a tunnel.",
    };
  }
  return {
    canReconnect: false,
    message:
      "GitHub didn’t accept the connection for new releases. Try again, and reconnect GitHub if it keeps failing.",
  };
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
    toast.error(convexErrorMessage(error, failureMessage));
    return false;
  }
}
