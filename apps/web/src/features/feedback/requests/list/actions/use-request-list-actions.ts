"use client";

import { useAtom, useSetAtom } from "jotai";
import { useEffect, useState } from "react";
import type { OwnerChoice } from "@/features/feedback/actions/use-assign-owner";
import { useAssignOwner } from "@/features/feedback/actions/use-assign-owner";
import { useMoveStage } from "@/features/feedback/actions/use-move-stage";
import { useListMenu } from "@/features/feedback/requests/list/actions/use-list-menu";
import type { RequestGroup } from "@/features/feedback/requests/list/group-requests";
import { groupOf } from "@/features/feedback/requests/list/group-requests";
import type { useHeldRows } from "@/features/feedback/requests/list/use-held-rows";
import { focusRow } from "@/features/feedback/requests/list/use-row-keys";
import type {
  RequestId,
  RequestRow,
  RequestWorkspace,
  Stage,
} from "@/features/feedback/workspace/types";
import { listVisitAtom } from "@/store/requests";

/** What a row, its keys, its menu and the selection bar can do. */
export interface RequestListActions extends ReturnType<typeof useListMenu> {
  assign: (requests: readonly RequestRow[], owner: OwnerChoice) => void;
  clearSelection: () => void;
  move: (requests: readonly RequestRow[], stage: Stage) => void;
  /** The request somebody just came back from. */
  openedId: RequestId | null;
  rememberVisit: (id: RequestId) => void;
  /** Brings that request back into view, with the focus on it. */
  returnTo: (link: HTMLElement | null) => void;
  selectedIds: ReadonlySet<RequestId>;
  stages: readonly Stage[];
  toggle: (id: RequestId) => void;
  workspace: RequestWorkspace;
}

/** Not when somebody is already busy with something else on the page. */
const focusOnReturn = (link: HTMLElement) => {
  if (document.activeElement?.contains(link)) {
    link.scrollIntoView({ block: "center" });
    link.focus({ preventScroll: true });
  }
};

/**
 * The request somebody comes back from. It counts for one visit of the list, so
 * a reload, or coming from somewhere else later, starts at the top.
 */
function useWayBack() {
  const [{ openedId: leftFor }, setVisit] = useAtom(listVisitAtom);
  const [openedId, setOpenedId] = useState(leftFor);
  useEffect(() => {
    setVisit((visit) => ({ ...visit, openedId: null }));
  }, [setVisit]);
  return {
    openedId,
    returnTo: (link: HTMLElement | null) => {
      if (link) {
        focusOnReturn(link);
        setOpenedId(null);
      }
    },
  };
}

function useSelection() {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<RequestId>>(
    new Set<RequestId>()
  );
  const toggle = (id: RequestId) =>
    setSelectedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  const clearSelection = () => {
    const lastId = [...selectedIds].at(-1);
    if (lastId) {
      focusRow(lastId);
      setSelectedIds(new Set<RequestId>());
    }
  };
  return {
    clearSelection,
    selectedIds,
    toggle,
  };
}

interface ListOnScreen {
  groups: readonly RequestGroup<RequestRow>[];
  heldRows: ReturnType<typeof useHeldRows>;
  listHref: string;
  stages: readonly Stage[];
  workspace: RequestWorkspace;
}

export function useRequestListActions({
  groups,
  heldRows: { held, hold },
  listHref,
  stages,
  workspace,
}: ListOnScreen): RequestListActions {
  const setVisit = useSetAtom(listVisitAtom);
  const wayBack = useWayBack();
  const menus = useListMenu();
  const selection = useSelection();
  const moveStage = useMoveStage();
  const assignOwner = useAssignOwner();
  return {
    ...menus,
    ...selection,
    ...wayBack,
    assign: assignOwner,
    move: (requests, stage) => {
      hold(
        requests.map((request) => ({
          _id: request._id,
          group: held.get(request._id) ?? groupOf(request),
        }))
      );
      moveStage(
        requests.map(({ _id }) => _id),
        stage
      );
    },
    rememberVisit: (openedId) =>
      setVisit({
        href: listHref,
        openedId,
        order: groups.flatMap((group) => group.requests.map(({ _id }) => _id)),
      }),
    stages,
    workspace,
  };
}
