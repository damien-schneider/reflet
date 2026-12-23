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
import { useKeptPlace } from "@/features/feedback/requests/list/use-kept-place";
import { RequestsList } from "@/features/feedback/requests/requests-list";
import { FirstRun } from "@/features/feedback/requests/state/first-run";
import { NoMatch } from "@/features/feedback/requests/state/no-match";
import { PlanNotice } from "@/features/feedback/requests/state/plan-notice";
import { useWorkspaceRequests } from "@/features/feedback/requests/use-workspace-requests";
import { SortingNotice } from "@/features/feedback/sorting/sorting-notice";
import type {
  RequestRow,
  RequestWorkspace,
  Stage,
} from "@/features/feedback/workspace/types";
import { WorkspaceGate } from "@/features/feedback/workspace/workspace-gate";
import { useSingleKey } from "@/hooks/use-single-key";

const TITLE = PAGE_NAMES[""];

interface RequestsContentProps {
  onNewRequest: () => void;
  workspace: RequestWorkspace;
}

interface FoundRequestsProps extends RequestsContentProps {
  /** Those the filters leave. */
  matches: readonly RequestRow[];
  narrowing: ReturnType<typeof useRequestFilters>;
  /** Undefined while they load. */
  requests: readonly RequestRow[] | undefined;
  stages: readonly Stage[];
}

/** The list, or why there is none. */
function FoundRequests({
  matches,
  narrowing: { clear, filters, listHref },
  onNewRequest,
  requests,
  stages,
  workspace,
}: FoundRequestsProps) {
  const heldRows = useHeldRows();
  const { keptPlace, listProps } = useKeptPlace();
  if (requests === undefined) {
    return <ListSkeleton label="Loading requests" rows={8} shape="request" />;
  }
  const { held } = heldRows;
  const groups = groupRequests(matches, { held, sort: filters.sort });
  const nothing =
    requests.length === 0 ? (
      <FirstRun onNewRequest={onNewRequest} workspace={workspace} />
    ) : (
      <NoMatch onClear={clear} query={filters.query} />
    );
  return (
    <div
      {...listProps}
      className="flex flex-1 flex-col gap-6 outline-none"
      tabIndex={-1}
    >
      {matches.length === 0 ? (
        nothing
      ) : (
        <RequestsList
          filters={filters}
          groups={groups}
          heldRows={heldRows}
          keptPlace={keptPlace}
          listHref={listHref}
          requests={requests}
          stages={stages}
          workspace={workspace}
        />
      )}
    </div>
  );
}

function RequestsContent(props: RequestsContentProps) {
  const { workspace } = props;
  const viewerId = useViewerId();
  const narrowing = useRequestFilters();
  const { clear, filters, update } = narrowing;
  const requests = useWorkspaceRequests(workspace.id, filters.query);
  const stages =
    useQuery(api.organizations.statuses.list, {
      organizationId: workspace.id,
    }) ?? [];
  const matches = (requests ?? []).filter(requestMatcher(filters, viewerId));
  const isCounted = requests !== undefined && isNarrowed(filters);
  return (
    <div className="flex flex-1 flex-col gap-6">
      {requests?.length === 0 ? null : (
        <>
          <RequestControls
            counts={
              requests ? audienceCounts(requests, filters, viewerId) : null
            }
            filters={filters}
            onChange={update}
            onClear={clear}
            stages={stages}
            workspace={workspace}
          />
          <MatchCount
            count={isCounted ? matches.length : null}
            noun="request"
          />
        </>
      )}
      <FoundRequests
        {...props}
        matches={matches}
        narrowing={narrowing}
        requests={requests}
        stages={stages}
      />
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
