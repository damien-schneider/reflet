"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/state/empty-state";
import { TrashList, TrashSkeleton } from "@/features/feedback/trash/trash-list";
import { membersHref } from "@/features/feedback/workspace/request-links";
import { RequestsSubpage } from "@/features/feedback/workspace/requests-subpage";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";

function TrashFrame({ children, slug }: { children: ReactNode; slug: string }) {
  return (
    <RequestsSubpage
      crumb="Trash"
      slug={slug}
      summary="Deleted requests stay for 30 days. After that they are gone for good."
      title="Trash"
    >
      {children}
    </RequestsSubpage>
  );
}

function AdminsOnly({ slug }: { slug: string }) {
  return (
    <EmptyState
      action={
        <ButtonLink
          render={<Link href={membersHref(slug)} />}
          variant="surface"
        >
          View members
        </ButtonLink>
      }
      className="py-16"
      description="Ask one of them to restore a request for you."
      title="Only admins can open the trash"
    />
  );
}

export function TrashPage({ slug }: { slug: string }) {
  return (
    <WorkspaceGate
      loading={
        <TrashFrame slug={slug}>
          <TrashSkeleton />
        </TrashFrame>
      }
      slug={slug}
    >
      {(workspace) => (
        <TrashFrame slug={slug}>
          {workspace.isAdmin ? (
            <TrashList workspace={workspace} />
          ) : (
            <AdminsOnly slug={slug} />
          )}
        </TrashFrame>
      )}
    </WorkspaceGate>
  );
}
