"use client";

import type { RequestFilters } from "@/features/feedback/requests/filters/request-filters";
import { isNarrowed } from "@/features/feedback/requests/filters/request-filters";
import { RequestContextMenu } from "@/features/feedback/requests/list/actions/request-context-menu";
import { useRequestListActions } from "@/features/feedback/requests/list/actions/use-request-list-actions";
import type { RequestGroup as Group } from "@/features/feedback/requests/list/group-requests";
import { RequestGroup } from "@/features/feedback/requests/list/request-group";
import type { useHeldRows } from "@/features/feedback/requests/list/use-held-rows";
import type { KeptPlace } from "@/features/feedback/requests/list/use-kept-place";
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
  keptPlace: KeptPlace;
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
  keptPlace,
  listHref,
  requests,
  stages,
  workspace,
}: RequestsListProps) {
  const actions = useRequestListActions({
    groups,
    heldRows,
    keptPlace,
    listHref,
    stages,
    workspace,
  });
  const selected = requests.filter(({ _id }) => actions.selectedIds.has(_id));
  useRowKeys(requests, workspace.isAdmin, {
    onClearSelection: actions.clearSelection,
    onToggle: actions.toggle,
    openMenu: (kind, rowId) => {
      const at = selected.length > 0 ? "selection" : rowId;
      if (at) {
        actions.showMenu(at, kind);
      }
    },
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
      <SelectionBar actions={actions} requests={selected} />
    </>
  );
}
