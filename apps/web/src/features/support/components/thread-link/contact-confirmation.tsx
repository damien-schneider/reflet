"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeSimpleOpenIcon, LinkBreakIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/state/empty-state";
import { LinkShell } from "@/features/support/components/thread-link/link-shell";
import { convexErrorMessage } from "@/lib/convex-error-message";

type Confirmation =
  | { kind: "checking" }
  | { kind: "confirmed"; orgName: string; orgSlug: string }
  | { kind: "failed"; message: string };

const INCOMPLETE_LINK =
  "This link is incomplete. Use the confirmation link from your email.";
const EXPIRED_LINK =
  "This link may have expired. Send a new message to get a new one.";

function useConfirmation(token: string | null): Confirmation {
  const confirm = useMutation(api.support.email.contacts.confirmContact);
  const [confirmation, setConfirmation] = useState<Confirmation>(
    token ? { kind: "checking" } : { kind: "failed", message: INCOMPLETE_LINK }
  );
  const askedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token || askedForRef.current === token) {
      return;
    }
    askedForRef.current = token;
    confirm({ token })
      .then((org) => setConfirmation({ kind: "confirmed", ...org }))
      .catch((error: unknown) =>
        setConfirmation({
          kind: "failed",
          message: convexErrorMessage(error, EXPIRED_LINK),
        })
      );
  }, [confirm, token]);

  return confirmation;
}

export function ContactConfirmationPending() {
  return (
    <LinkShell>
      <div
        className="flex flex-1 flex-col items-center justify-center gap-3"
        role="status"
      >
        <Spinner size="lg" />
        <Text as="p" tone="muted">
          Confirming your email…
        </Text>
      </div>
    </LinkShell>
  );
}

function Failed({ message }: { message: string }) {
  return (
    <LinkShell>
      <EmptyState
        action={
          <ButtonLink render={<Link href="/" />} size="lg" variant="surface">
            Go to homepage
          </ButtonLink>
        }
        className="flex-1"
        description={message}
        headingLevel={1}
        icon={<LinkBreakIcon aria-hidden="true" />}
        title="Couldn’t confirm"
      />
    </LinkShell>
  );
}

/** Proves an address is theirs, so answers may go there. */
export function ContactConfirmation() {
  const confirmation = useConfirmation(useSearchParams().get("token"));
  if (confirmation.kind === "checking") {
    return <ContactConfirmationPending />;
  }
  if (confirmation.kind === "failed") {
    return <Failed message={confirmation.message} />;
  }
  const { orgName, orgSlug } = confirmation;
  return (
    <LinkShell team={{ name: orgName, slug: orgSlug }}>
      <EmptyState
        action={
          <ButtonLink
            render={<Link href={`/${orgSlug}/support`} />}
            size="lg"
            variant="solid"
          >
            Go to support
          </ButtonLink>
        }
        className="flex-1"
        description={`We’ll email you when ${orgName} replies.`}
        headingLevel={1}
        icon={<EnvelopeSimpleOpenIcon aria-hidden="true" />}
        title="Email confirmed"
      />
    </LinkShell>
  );
}
