"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSetAtom } from "jotai";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard } from "@/components/list/rows/row-card";
import { Page } from "@/components/page/page-frame";
import { SectionHead } from "@/components/page/section/section-head";
import type { Workspace } from "@/features/organizations/components/home/workspace-row";
import { WorkspaceRow } from "@/features/organizations/components/home/workspace-row";
import { WorkspacesWelcome } from "@/features/organizations/components/home/workspaces-welcome";
import type { MyInvitation } from "@/features/organizations/components/invitation/invitation-rows";
import { InvitationRows } from "@/features/organizations/components/invitation/invitation-rows";
import { sharedNames } from "@/features/organizations/lib/shared-names";
import { countOf, wordFor } from "@/lib/count-words";
import { createWorkspaceOpenAtom } from "@/store/dashboard-atoms";

const summarize = (workspaces: readonly Workspace[]): string => {
  const waiting = workspaces.filter(
    ({ waiting: counts }) => counts && counts.conversations + counts.reviews > 0
  ).length;
  const total = `You are in ${countOf(workspaces.length, "workspace")}.`;
  if (waiting === 0) {
    return `${total} Nothing waits for you.`;
  }
  return `${total} ${wordFor(waiting, "One needs", `${waiting} need`)} an answer.`;
};

function InvitationSection({
  invitations,
}: {
  invitations: readonly MyInvitation[];
}) {
  return (
    <section aria-label="Invitations" className="flex flex-col gap-4">
      <SectionHead count={invitations.length} title="Invitations" />
      <InvitationRows invitations={invitations} />
    </section>
  );
}

/** Every workspace you are in, what waits in it, and who invited you. */
export function WorkspacesHome() {
  const workspaces = useQuery(api.organizations.queries.list);
  const invitations =
    useQuery(api.organizations.invitations.listMyPendingInvitations) ?? [];
  const setCreateOpen = useSetAtom(createWorkspaceOpenAtom);
  const shared = sharedNames(workspaces ?? []);

  if (workspaces?.length === 0) {
    return <WorkspacesWelcome invitations={invitations} />;
  }

  return (
    <Page
      actions={
        <Button onClick={() => setCreateOpen(true)} variant="solid">
          <Plus aria-hidden="true" />
          Create a workspace
        </Button>
      }
      summary={workspaces ? summarize(workspaces) : null}
      title="Workspaces"
    >
      <div className="flex flex-col gap-10">
        {invitations.length > 0 ? (
          <InvitationSection invitations={invitations} />
        ) : null}
        {workspaces ? (
          <RowCard label="Workspaces">
            {workspaces.map((workspace) => (
              <WorkspaceRow
                isNameShared={shared.has(workspace.name)}
                key={workspace._id}
                workspace={workspace}
              />
            ))}
          </RowCard>
        ) : (
          <ListSkeleton label="Loading workspaces" rows={3} shape="message" />
        )}
      </div>
    </Page>
  );
}
