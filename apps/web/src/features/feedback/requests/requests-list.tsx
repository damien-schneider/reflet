"use client";

import type { RequestFilters } from "@/features/feedback/requests/filters/request-filters";
import { isNarrowed } from "@/features/feedback/requests/filters/request-filters";
import type { RequestGroup as Group } from "@/features/feedback/requests/list/group-requests";
import { RequestContextMenu } from "@/features/feedback/requests/list/request-context-menu";
import { RequestGroup } from "@/features/feedback/requests/list/request-group";
import type { useHeldRows } from "@/features/feedback/requests/list/use-held-rows";
import { useRequestListActions } from "@/features/feedback/requests/list/use-request-list-actions";
import { useRowKeys } from "@/features/feedback/requests/list/use-row-keys";
import { SelectionBar } from "@/features/feedback/requests/selection/selection-bar";
import type {
  RequestRow,
  RequestWorkspace,
  Stage,
} from "@/features/feedback/workspace/types";

interface RequestsListProps {
  filters: RequestFilters;
  groups: readonly Group<RequestRow>[];
  heldRows: ReturnType<typeof useHeldRows>;
  listHref: string;
  /** Every request, also those the filters hide. */
  requests: readonly RequestRow[];
  stages: readonly Stage[];
  workspace: RequestWorkspace;
}

export function RequestsList({
  filters,
  groups,
  heldRows,
  listHref,
  requests,
  stages,
  workspace,
}: RequestsListProps) {
  const actions = useRequestListActions({
    groups,
    heldRows,
    listHref,
    stages,
    workspace,
  });
  useRowKeys(requests, {
    onClearSelection: actions.clearSelection,
    onOwner: workspace.isAdmin
      ? (id) => actions.setMenu({ id, kind: "owner" })
      : undefined,
    onStage: (id) => actions.setMenu({ id, kind: "stage" }),
    onToggle: actions.toggle,
  });
  const narrowed = isNarrowed(filters);
  return (
    <>
      <RequestContextMenu actions={actions} requests={requests}>
        {groups.map((group) =>
          narrowed && group.requests.length === 0 ? null : (
            <RequestGroup
              actions={actions}
              group={group}
              key={group.id}
              startsOpen={narrowed || filters.showsDone}
            />
          )
        )}
      </RequestContextMenu>
      <SelectionBar
        actions={actions}
        requests={requests.filter(({ _id }) => actions.selectedIds.has(_id))}
      />
    </>
  );
}
