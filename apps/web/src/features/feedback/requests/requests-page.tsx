"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { PlusIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Page } from "@/components/page/page-frame";
import { MatchCount } from "@/components/state/match-count";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { NewRequestDialog } from "@/features/feedback/new-request/new-request-dialog";
import { useNewRequestDialog } from "@/features/feedback/new-request/use-new-request-dialog";
import { useViewerId } from "@/features/feedback/properties/use-viewer-id";
import { audienceCounts } from "@/features/feedback/requests/filters/audience-counts";
import { RequestControls } from "@/features/feedback/requests/filters/request-controls";
import {
  isNarrowed,
  requestMatcher,
} from "@/features/feedback/requests/filters/request-filters";
import { useRequestFilters } from "@/features/feedback/requests/filters/use-request-filters";
import { RequestsMenu } from "@/features/feedback/requests/head/requests-menu";
import { RequestsWaysIn } from "@/features/feedback/requests/head/requests-summary";
import { summaryText } from "@/features/feedback/requests/head/summary-text";
import { groupRequests } from "@/features/feedback/requests/list/group-requests";
import { useHeldRows } from "@/features/feedback/requests/list/use-held-rows";
import { RequestsList } from "@/features/feedback/requests/requests-list";
import { FirstRun } from "@/features/feedback/requests/state/first-run";
import { NoMatch } from "@/features/feedback/requests/state/no-match";
import { PlanNotice } from "@/features/feedback/requests/state/plan-notice";
import { useWorkspaceRequests } from "@/features/feedback/requests/use-workspace-requests";
import { SortingNotice } from "@/features/feedback/sorting/sorting-notice";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";
import { useSingleKey } from "@/hooks/use-single-key";

const TITLE = PAGE_NAMES[""];

interface RequestsContentProps {
  onNewRequest: () => void;
  workspace: RequestWorkspace;
}

function RequestsContent({ onNewRequest, workspace }: RequestsContentProps) {
  const viewerId = useViewerId();
  const heldRows = useHeldRows();
  const { clear, filters, listHref, update } = useRequestFilters();
  const requests = useWorkspaceRequests(workspace.id, filters.query);
  const stages =
    useQuery(api.organizations.statuses.list, {
      organizationId: workspace.id,
    }) ?? [];
  if (requests?.length === 0) {
    return <FirstRun onNewRequest={onNewRequest} workspace={workspace} />;
  }
  const matches = (requests ?? []).filter(requestMatcher(filters, viewerId));
  const isCounted = requests !== undefined && isNarrowed(filters);
  return (
    <div className="flex flex-1 flex-col gap-6">
      <RequestControls
        counts={requests ? audienceCounts(requests, filters, viewerId) : null}
        filters={filters}
        onChange={update}
        onClear={clear}
        stages={stages}
        workspace={workspace}
      />
      <MatchCount count={isCounted ? matches.length : null} noun="request" />
      {requests === undefined ? (
        <ListSkeleton label="Loading requests" rows={8} shape="request" />
      ) : null}
      {requests && matches.length === 0 ? (
        <NoMatch onClear={clear} query={filters.query} />
      ) : null}
      {requests && matches.length > 0 ? (
        <RequestsList
          filters={filters}
          groups={groupRequests(matches, {
            held: heldRows.held,
            sort: filters.sort,
          })}
          heldRows={heldRows}
          listHref={listHref}
          requests={requests}
          stages={stages}
          workspace={workspace}
        />
      ) : null}
    </div>
  );
}

function Requests({ workspace }: { workspace: RequestWorkspace }) {
  const summary = useQuery(api.feedback.requests.summary, {
    organizationId: workspace.id,
  });
  const newRequest = useNewRequestDialog();
  const shortcut = useSingleKey("n");
  return (
    <Page
      actions={
        <div className="flex items-center gap-2">
          <RequestsMenu workspace={workspace} />
          <Button
            aria-keyshortcuts={shortcut}
            onClick={newRequest.show}
            variant="solid"
          >
            <PlusIcon aria-hidden="true" />
            New request
          </Button>
        </div>
      }
      meta={<RequestsWaysIn slug={workspace.slug} summary={summary} />}
      summary={summary ? summaryText(summary) : null}
      title={TITLE}
    >
      <div className="flex flex-col gap-3 not-empty:mb-6">
        <PlanNotice workspace={workspace} />
        <SortingNotice workspaceId={workspace.id} />
      </div>
      <RequestsContent onNewRequest={newRequest.show} workspace={workspace} />
      <NewRequestDialog
        onOpenChange={newRequest.setIsOpen}
        open={newRequest.isOpen}
        workspace={workspace}
      />
    </Page>
  );
}

export function RequestsPage({ slug }: { slug: string }) {
  return (
    <WorkspaceGate
      loading={
        <Page summary={null} title={TITLE}>
          <ListSkeleton label="Loading requests" rows={8} shape="request" />
        </Page>
      }
      slug={slug}
    >
      {(workspace) => <Requests workspace={workspace} />}
    </WorkspaceGate>
  );
}
