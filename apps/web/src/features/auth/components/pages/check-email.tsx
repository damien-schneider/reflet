"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeSimple } from "@phosphor-icons/react";
import Link from "next/link";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { MailboxLink } from "@/features/auth/components/pages/mailbox-link";
import {
  ResendButton,
  ResendResult,
} from "@/features/auth/components/pages/resend-button";
import { useResendVerification } from "@/features/auth/hooks/use-resend-verification";
import type { AuthTrip } from "@/features/auth/lib/auth-trip";
import { authPath } from "@/features/auth/lib/auth-trip";
import { mailboxOf } from "@/features/auth/lib/mailbox";

function CheckEmailActions({
  email,
  redirectTo,
}: AuthTrip & { email: string }) {
  const { isSending, resend, result, secondsLeft } =
    useResendVerification(redirectTo);

  return (
    <>
      <MailboxLink email={email} />
      <ResendButton
        isSending={isSending}
        onResend={() => resend(email)}
        secondsLeft={secondsLeft}
        variant={mailboxOf(email) ? "surface" : "solid"}
      />
      <ResendResult result={result} />
    </>
  );
}

/** The last step of a new account: the link is in the inbox. */
export function CheckEmail({ email, redirectTo }: AuthTrip) {
  return (
    <AuthStatusCard
      actions={
        <>
          {email ? (
            <CheckEmailActions email={email} redirectTo={redirectTo} />
          ) : null}
          <Text as="p" className="text-center" size="label" tone="muted">
            Nothing after a minute? Look in your spam folder.
          </Text>
          <ButtonLink
            className="self-center"
            render={<Link href={authPath("sign-in", { redirectTo })} />}
            size="sm"
            variant="ghost"
          >
            Wrong address? Start over
          </ButtonLink>
        </>
      }
      icon={EnvelopeSimple}
      title="Check your inbox"
    >
      {email ? (
        <>
          We sent a link to{" "}
          <Text as="strong" tone="foreground" weight="medium">
            {email}
          </Text>
          . Open it on this device to verify your email and finish signing in.
        </>
      ) : (
        "We sent you a link. Open it on this device to verify your email and finish signing in."
      )}
    </AuthStatusCard>
  );
}
