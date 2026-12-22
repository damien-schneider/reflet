"use client";

import { useAtom } from "jotai";
import { useState } from "react";
import type { OwnerChoice } from "@/features/feedback/actions/use-assign-owner";
import { useAssignOwner } from "@/features/feedback/actions/use-assign-owner";
import { useMoveStage } from "@/features/feedback/actions/use-move-stage";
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

interface OpenMenu {
  id: RequestId;
  kind: "owner" | "stage";
}

/** What a row, its keys, its menu and the selection bar can do. */
export interface RequestListActions {
  assign: (requests: readonly RequestRow[], owner: OwnerChoice) => void;
  clearSelection: () => void;
  isMenuOpen: (id: RequestId, kind: OpenMenu["kind"]) => boolean;
  move: (requests: readonly RequestRow[], stage: Stage) => void;
  /** The request somebody just came back from. */
  openedId: RequestId | null;
  rememberVisit: (id: RequestId) => void;
  /** Brings that request back into view, with the focus on it. */
  returnTo: (link: HTMLElement | null) => void;
  selectedIds: ReadonlySet<RequestId>;
  setMenu: (menu: OpenMenu | null) => void;
  stages: readonly Stage[];
  toggle: (id: RequestId) => void;
  workspace: RequestWorkspace;
}

const focusOnReturn = (link: HTMLElement | null) => {
  if (link && document.activeElement === document.body) {
    link.scrollIntoView({ block: "center" });
    link.focus({ preventScroll: true });
  }
};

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
  const [visit, setVisit] = useAtom(listVisitAtom);
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const selection = useSelection();
  const moveStage = useMoveStage();
  const assignOwner = useAssignOwner();
  return {
    ...selection,
    assign: assignOwner,
    isMenuOpen: (id, kind) => menu?.id === id && menu.kind === kind,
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
    openedId: visit.openedId,
    rememberVisit: (openedId) =>
      setVisit({
        href: listHref,
        openedId,
        order: groups.flatMap((group) => group.requests.map(({ _id }) => _id)),
      }),
    returnTo: focusOnReturn,
    setMenu,
    stages,
    workspace,
  };
}
