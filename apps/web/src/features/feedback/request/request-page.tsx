"use client";

import { MissingPage } from "@/components/page/missing-page";
import { pageLink } from "@/features/dashboard/lib/navigation/page-names";
import { RequestSkeleton } from "@/features/feedback/request/request-skeleton";
import { RequestView } from "@/features/feedback/request/request-view";
import { useRequest } from "@/features/feedback/request/use-request";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";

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
    <MissingPage list={pageLink(workspace.slug, "")} thing="request" />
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
