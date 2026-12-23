"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { sendResetLink } from "@/features/auth/lib/auth-emails";
import { withPending } from "@/lib/with-pending";

/** For an account that has only ever signed in with Google or GitHub. */
export function SetPasswordLink({ email }: { email: string | undefined }) {
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const sendLink = async () => {
    if (!email) {
      return;
    }
    await withPending(setIsSending, async () => {
      const failure = await sendResetLink({
        email,
        // The page that asked, in the dashboard or in a portal.
        redirectTo: window.location.pathname,
      });
      if (failure) {
        toast.error(failure);
        return;
      }
      setSentTo(email);
    });
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        disabled={isSending || !email}
        focusableWhenDisabled
        onClick={sendLink}
        variant="surface"
      >
        {isSending ? <Spinner data-icon="inline-start" size="xs" /> : null}
        Email me a link to set a password
      </Button>
      <Text as="p" className="empty:hidden" role="status" tone="muted">
        {sentTo ? `Check ${sentTo} for a link to set your password.` : null}
      </Text>
    </div>
  );
}
