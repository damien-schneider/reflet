"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import { DetailPage } from "@/components/page/detail-page";
import { TopBar } from "@/components/page/top-bar";
import { EmptyState } from "@/components/state/empty-state";
import { RequestSkeleton } from "@/features/feedback/request/request-skeleton";
import { RequestView } from "@/features/feedback/request/request-view";
import { useRequest } from "@/features/feedback/request/use-request";
import { requestsHref } from "@/features/feedback/workspace/request-links";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";

function MissingRequest({ slug }: { slug: string }) {
  const listHref = requestsHref(slug);
  return (
    <DetailPage
      bar={
        <TopBar
          back={{ href: listHref, label: "all requests" }}
          crumbs={[{ href: listHref, label: "Feedback" }]}
        />
      }
    >
      <EmptyState
        action={
          <ButtonLink render={<Link href={listHref} />} variant="surface">
            See all requests
          </ButtonLink>
        }
        className="flex-1"
        description="It was deleted, or the link is not complete."
        title="This request is gone"
      />
    </DetailPage>
  );
}

function LoadedRequest({
  param,
  workspace,
}: {
  param: string;
  workspace: RequestWorkspace;
}) {
  const request = useRequest(param, workspace.id);
  if (request === undefined) {
    return <RequestSkeleton slug={workspace.slug} />;
  }
  return request === null ? (
    <MissingRequest slug={workspace.slug} />
  ) : (
    <RequestView key={request._id} request={request} workspace={workspace} />
  );
}

interface RequestPageProps {
  /** From the address, so it can be anything. */
  requestParam: string;
  slug: string;
}

export function RequestPage({ requestParam, slug }: RequestPageProps) {
  return (
    <WorkspaceGate loading={<RequestSkeleton slug={slug} />} slug={slug}>
      {(workspace) => (
        <LoadedRequest param={requestParam} workspace={workspace} />
      )}
    </WorkspaceGate>
  );
}
