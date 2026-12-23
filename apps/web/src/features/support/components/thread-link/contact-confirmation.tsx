"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { EnvelopeSimpleOpenIcon, LinkBreakIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PendingCard } from "@/features/auth/components/auth-status-card";
import { portalLinks } from "@/features/portal/lib/portal-links";
import { SoloCard, SoloStatus } from "@/features/portal/shell/solo-status";
import { useLinkShell } from "@/features/support/components/thread-link/link-shell";

type Confirmation =
  | { kind: "checking" }
  | { kind: "confirmed"; orgName: string; orgSlug: string }
  | { kind: "failed" };

function useConfirmation(token: string | null): Confirmation {
  const confirm = useMutation(api.support.email.contacts.confirmContact);
  const [confirmation, setConfirmation] = useState<Confirmation>({
    kind: token ? "checking" : "failed",
  });
  const askedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token || askedForRef.current === token) {
      return;
    }
    askedForRef.current = token;
    confirm({ token })
      .then((org) => setConfirmation({ kind: "confirmed", ...org }))
      .catch(() => setConfirmation({ kind: "failed" }));
  }, [confirm, token]);

  return confirmation;
}

export function ContactConfirmationPending() {
  return (
    <SoloCard>
      <PendingCard>Confirming your email…</PendingCard>
    </SoloCard>
  );
}

function Confirmed({ name, slug }: { name: string; slug: string }) {
  return (
    <SoloStatus
      action={
        <ButtonLink
          render={<Link href={portalLinks(`/${slug}`).support} />}
          size="lg"
          variant="solid"
        >
          Go to support
        </ButtonLink>
      }
      icon={EnvelopeSimpleOpenIcon}
      shell={useLinkShell({ name, slug })}
      title="Email confirmed"
    >
      We’ll email you when {name} replies.
    </SoloStatus>
  );
}

/** Proves an address is theirs, so answers may go there. */
export function ContactConfirmation() {
  const confirmation = useConfirmation(useSearchParams().get("token"));
  if (confirmation.kind === "checking") {
    return <ContactConfirmationPending />;
  }
  if (confirmation.kind === "failed") {
    return (
      <SoloStatus
        icon={LinkBreakIcon}
        title="This link no longer works"
        tone="danger"
      >
        It was already used, or it is incomplete. If you confirmed before, you
        get the team’s answers by email. If not, write to them again to get a
        new link.
      </SoloStatus>
    );
  }
  return <Confirmed name={confirmation.orgName} slug={confirmation.orgSlug} />;
}
