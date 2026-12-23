"use client";

import { MissingPage } from "@/components/page/missing-page";
import { pageLink } from "@/features/dashboard/lib/navigation/page-names";
import { RequestSkeleton } from "@/features/feedback/request/request-skeleton";
import { RequestView } from "@/features/feedback/request/request-view";
import type { BackLink } from "@/features/feedback/request/use-neighbours";
import { useBackLink } from "@/features/feedback/request/use-neighbours";
import { useRequest } from "@/features/feedback/request/use-request";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";

function LoadedRequest({
  back,
  param,
  workspace,
}: {
  back: BackLink;
  param: string;
  workspace: RequestWorkspace;
}) {
  const request = useRequest(param, workspace.id);
  if (request === undefined) {
    return <RequestSkeleton back={back} />;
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
  const back = useBackLink(slug, requestParam);
  return (
    <WorkspaceGate loading={<RequestSkeleton back={back} />} slug={slug}>
      {(workspace) => (
        <LoadedRequest back={back} param={requestParam} workspace={workspace} />
      )}
    </WorkspaceGate>
  );
}
