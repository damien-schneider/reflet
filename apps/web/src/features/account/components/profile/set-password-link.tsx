"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { withPending } from "@/lib/with-pending";

const SEND_LINK_FAILED = "Couldn’t send the link. Try again.";

/** For an account that has only ever signed in with Google or GitHub. */
export function SetPasswordLink({ email }: { email: string | undefined }) {
  const [isSending, setIsSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const sendLink = async () => {
    if (!email) {
      return;
    }
    await withPending(setIsSending, async () => {
      try {
        const { error } = await authClient.requestPasswordReset({
          email,
          redirectTo: "/auth/reset-password",
        });
        if (error) {
          toast.error(error.message || SEND_LINK_FAILED);
          return;
        }
        setSentTo(email);
      } catch {
        toast.error(SEND_LINK_FAILED);
      }
    });
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        disabled={isSending || !email}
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
