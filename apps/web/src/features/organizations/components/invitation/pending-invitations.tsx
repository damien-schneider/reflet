"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { InvitationRows } from "@/features/organizations/components/invitation/invitation-rows";
import { OutsidePage } from "@/features/organizations/components/invitation/outside-page";

/** Shown once after signing in, when a workspace waits for you. */
export function PendingInvitations() {
  const router = useRouter();
  const invitations = useQuery(
    api.organizations.invitations.listMyPendingInvitations
  );
  const isDone = invitations?.length === 0;

  return (
    <OutsidePage
      description={
        isDone
          ? "You answered every invitation."
          : "Join the workspaces you were invited to. You can also do it later, from your workspaces."
      }
      title="You’re invited"
    >
      {invitations ? null : <Skeleton className="h-16 w-full" />}
      {invitations && !isDone ? (
        <InvitationRows
          invitations={invitations}
          onJoined={(remaining) =>
            remaining === 0 ? router.push("/dashboard") : undefined
          }
        />
      ) : null}
      <ButtonLink
        className="self-start"
        render={<Link href="/dashboard" />}
        variant={isDone ? "solid" : "ghost"}
      >
        {isDone ? "Open the dashboard" : "Skip for now"}
      </ButtonLink>
    </OutsidePage>
  );
}
