import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import type { ComposeBlocker } from "@reflet/backend/convex/support/email/compose";
import Link from "next/link";
import { EmptyState } from "@/components/state/empty-state";

const BLOCKERS = {
  no_verified_domain: {
    action: "Set up your domain",
    description:
      "To write to somebody first, Reflet sends from an address on your own domain. Verify one and come back.",
    title: "Verify a sending domain first",
  },
  not_pro: {
    action: "See support email",
    description:
      "Answering people who write to you works on every plan. Writing to them first is part of Pro and needs a verified sending domain.",
    title: "Starting emails is part of Pro",
  },
  paused: {
    action: "See support email",
    description:
      "Email to your customers is paused for this workspace. Contact Reflet support to resume sending.",
    title: "Email sending is paused",
  },
} as const satisfies Record<
  ComposeBlocker,
  { action: string; description: string; title: string }
>;

interface EmailBlockerProps {
  blocker: ComposeBlocker;
  orgSlug: string;
}

/** Why nobody can write an email yet, and where to change that. */
export function EmailBlocker({ blocker, orgSlug }: EmailBlockerProps) {
  const { action, description, title } = BLOCKERS[blocker];
  return (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href={`/dashboard/${orgSlug}/project/support-email`} />}
          variant="surface"
        >
          {action}
        </ButtonLink>
      }
      description={description}
      icon={<EnvelopeSimpleIcon aria-hidden="true" />}
      title={title}
    />
  );
}
