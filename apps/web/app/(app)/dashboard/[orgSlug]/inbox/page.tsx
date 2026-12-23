"use client";

import { LockSimpleIcon } from "@phosphor-icons/react";
import { use } from "react";
import { EmptyState } from "@/components/state/empty-state";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { InboxSkeleton } from "@/features/inbox/components/inbox-skeleton";
import { InboxWorkspace } from "@/features/inbox/components/inbox-workspace";
import { useInboxTeam } from "@/features/inbox/hooks/use-inbox-team";

function NoAccess() {
  return (
    <>
      <h1 className="sr-only">Inbox</h1>
      <EmptyState
        description="Only admins and owners can open the inbox. Ask an owner to change your role."
        icon={<LockSimpleIcon aria-hidden="true" />}
        title="No access to the inbox"
      />
    </>
  );
}

export default function InboxPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const access = useInboxTeam(use(params).orgSlug);

  if (access.state === "ready") {
    return (
      <>
        <h1 className="sr-only">Inbox</h1>
        <InboxWorkspace team={access.team} />
      </>
    );
  }
  if (access.state === "loading") {
    return <InboxSkeleton />;
  }
  return access.state === "not-found" ? <OrgNotFound /> : <NoAccess />;
}
