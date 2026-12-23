"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { CheckCircle, ClockCountdown, LinkBreak } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { AuthStatusCard } from "@/features/auth/components/auth-status-card";
import { JoinWorkspace } from "@/features/organizations/components/invitation/join-workspace";

/** Why a link does not work any more, and what to do about it. */
const DEAD_ENDS = {
  accepted: {
    description: "You can open the workspace from your dashboard.",
    icon: CheckCircle,
    link: { href: "/dashboard", label: "Open the dashboard" },
    title: "This invitation was already accepted",
  },
  expired: {
    description: "Ask an admin of the workspace to send you a new one.",
    icon: ClockCountdown,
    link: { href: "/pending-invitations", label: "See your invitations" },
    title: "This invitation has expired",
  },
  missing: {
    description:
      "It doesn’t exist, or somebody canceled it. Ask an admin of the workspace to send you a new one.",
    icon: LinkBreak,
    link: { href: "/pending-invitations", label: "See your invitations" },
    title: "This invitation doesn’t work",
  },
} as const;

type DeadEnd = keyof typeof DEAD_ENDS;

const findDeadEnd = (
  invitation: { expiresAt: number; status: string } | null,
  now: number
): DeadEnd | null => {
  if (!invitation) {
    return "missing";
  }
  if (invitation.status === "accepted") {
    return "accepted";
  }
  return invitation.expiresAt < now || invitation.status === "expired"
    ? "expired"
    : null;
};

function InvitationLoading() {
  return (
    <main
      aria-busy="true"
      className="flex min-h-dvh items-center justify-center px-5 py-16"
    >
      <div className="flex w-full max-w-md flex-col gap-3">
        <p className="sr-only" role="status">
          Loading the invitation…
        </p>
        <Skeleton className="mb-3 size-10" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-5 h-10 w-36" />
      </div>
    </main>
  );
}

/** Where the link in an invitation leads, signed in or not. */
export function InvitationPage({ token }: { token: string }) {
  const invitation = useQuery(api.organizations.invitations.getByToken, {
    token,
  });
  const [openedAt] = useState(Date.now);

  if (invitation === undefined) {
    return <InvitationLoading />;
  }
  const deadEnd = findDeadEnd(invitation, openedAt);
  if (deadEnd) {
    const { description, icon, link, title } = DEAD_ENDS[deadEnd];
    return (
      <AuthStatusCard
        actions={
          <ButtonLink
            render={<Link href={link.href} />}
            size="lg"
            variant="surface"
          >
            {link.label}
          </ButtonLink>
        }
        icon={icon}
        title={title}
        tone={deadEnd === "accepted" ? "brand" : "danger"}
      >
        {description}
      </AuthStatusCard>
    );
  }
  return invitation ? (
    <JoinWorkspace invitation={invitation} token={token} />
  ) : null;
}
