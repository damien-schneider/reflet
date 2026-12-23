"use client";

import { useAtom } from "jotai";
import { useEffect, useState } from "react";
import { useListMenu } from "@/features/feedback/requests/list/actions/use-list-menu";
import { useRowChanges } from "@/features/feedback/requests/list/actions/use-row-changes";
import type { RequestGroup } from "@/features/feedback/requests/list/group-requests";
import {
  linkOfRow,
  rowAround,
} from "@/features/feedback/requests/list/rows-on-screen";
import type { useHeldRows } from "@/features/feedback/requests/list/use-held-rows";
import type { KeptPlace } from "@/features/feedback/requests/list/use-kept-place";
import { useWayBack } from "@/features/feedback/visit/use-way-back";
import type {
  RequestId,
  RequestRow,
  RequestWorkspace,
  Stage,
} from "@/features/feedback/workspace/types";
import { listVisitAtom } from "@/store/requests";

/** What a row, its keys, its menu and the selection bar can do. */
export interface RequestListActions
  extends ReturnType<typeof useListMenu>,
    ReturnType<typeof useRowChanges> {
  clearSelection: () => void;
  /** Takes requests that are gone out of the selection. */
  deselect: (requests: readonly RequestRow[]) => void;
  /** Before another page opens from a row, for the way back to it. */
  rememberVisit: (id: RequestId) => void;
  selectedIds: ReadonlySet<RequestId>;
  stages: readonly Stage[];
  toggle: (id: RequestId) => void;
  workspace: RequestWorkspace;
}

/**
 * Remembers the list for the request that opens, and the request for the way
 * back. That counts for one visit of the list, so a reload, or coming from
 * somewhere else later, starts at the top.
 */
function useVisit({
  groups,
  listHref,
}: Pick<ListOnScreen, "groups" | "listHref">) {
  const [visit, setVisit] = useAtom(listVisitAtom);
  useWayBack(visit, {
    linkTo: linkOfRow,
    show: (link) => link.scrollIntoView({ block: "center" }),
  });
  useEffect(() => {
    setVisit(({ href, order }) => ({ href, openedId: null, order }));
  }, [setVisit]);
  return (openedId: RequestId) =>
    setVisit({
      href: listHref,
      openedId,
      order: groups.flatMap(({ requests }) => requests.map(({ _id }) => _id)),
    });
}

function useSelection({ goTo }: KeptPlace) {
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
  const deselect = (requests: readonly RequestRow[]) =>
    setSelectedIds((current) => {
      const gone = new Set(requests.map(({ _id }) => _id));
      return new Set([...current].filter((id) => !gone.has(id)));
    });
  /** The bar goes, so whoever was in it returns to the row they chose last. */
  const clearSelection = () => {
    const lastId = [...selectedIds].at(-1);
    if (lastId) {
      setSelectedIds(new Set<RequestId>());
      if (!rowAround(document.activeElement)) {
        goTo([lastId]);
      }
    }
  };
  return { clearSelection, deselect, selectedIds, toggle };
}

interface ListOnScreen {
  groups: readonly RequestGroup<RequestRow>[];
  heldRows: ReturnType<typeof useHeldRows>;
  keptPlace: KeptPlace;
  listHref: string;
  stages: readonly Stage[];
  workspace: RequestWorkspace;
}

export function useRequestListActions({
  heldRows,
  keptPlace,
  stages,
  workspace,
  ...list
}: ListOnScreen): RequestListActions {
  const rememberVisit = useVisit(list);
  const menus = useListMenu();
  const selection = useSelection(keptPlace);
  const changes = useRowChanges(keptPlace, heldRows);
  return {
    ...changes,
    ...menus,
    ...selection,
    rememberVisit,
    stages,
    workspace,
  };
}
