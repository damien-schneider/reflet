import { authErrorMessage } from "@/features/auth/lib/auth-errors";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";
import { authPath } from "@/features/auth/lib/auth-trip";
import { authClient } from "@/lib/auth-client";

const NOT_SENT = "Couldn’t send the link. Check your connection and try again.";

/** The link brings them back with everything this trip knows. */
type Recipient = AuthTrip & { email: string };

type Send = () => Promise<{
  error: Parameters<typeof authErrorMessage>[0] | null;
}>;

/** Answers why the link could not be sent. */
async function failureOf(send: Send): Promise<string | null> {
  try {
    const { error } = await send();
    return error ? authErrorMessage(error, NOT_SENT) : null;
  } catch {
    return NOT_SENT;
  }
}

/** The link that proves an address and signs its owner in. */
export const sendVerificationLink = (to: Recipient): Promise<string | null> =>
  failureOf(() =>
    authClient.sendVerificationEmail({
      callbackURL: authPath("verify-email", to),
      email: to.email,
    })
  );

/** The link to choose a new password. */
export const sendResetLink = (to: Recipient): Promise<string | null> =>
  failureOf(() =>
    authClient.requestPasswordReset({
      email: to.email,
      redirectTo: authPath("reset-password", to),
    })
  );
