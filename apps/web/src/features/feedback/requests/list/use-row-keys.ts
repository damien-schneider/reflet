"use client";

import type { ListMenuKind } from "@/features/feedback/requests/list/actions/use-list-menu";
import {
  goToRow,
  rowAround,
  rowsOnScreen,
  rowUnderPointer,
} from "@/features/feedback/requests/list/rows-on-screen";
import { LIST_SHORTCUTS } from "@/features/feedback/workspace/shortcut-lists";
import type { RequestId } from "@/features/feedback/workspace/types";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";

/** The row with the focus, or else the one under the pointer. */
const currentRow = (): HTMLElement | null =>
  rowAround(document.activeElement) ?? rowUnderPointer();

const step = (by: 1 | -1) => {
  const rows = rowsOnScreen();
  const from = currentRow();
  const index = from ? rows.indexOf(from) + by : 0;
  const row = rows[Math.min(Math.max(index, 0), rows.length - 1)];
  if (row) {
    goToRow(row);
  }
};

interface RowKeyHandlers {
  onClearSelection: () => void;
  onToggle: (id: RequestId) => void;
  /** For the row you are on. The selection comes first when there is one. */
  openMenu: (kind: ListMenuKind, id: RequestId | undefined) => void;
}

/** J and K walk the rows, X selects the one you are on, S and A change it. */
export function useRowKeys(
  rows: readonly { _id: RequestId }[],
  isAdmin: boolean,
  { onClearSelection, onToggle, openMenu }: RowKeyHandlers
) {
  const currentId = (): RequestId | undefined => {
    const id = currentRow()?.dataset.requestId;
    return rows.find((candidate) => candidate._id === id)?._id;
  };
  usePageShortcuts(LIST_SHORTCUTS[isAdmin ? "admin" : "member"]);
  useKeyboardShortcuts({
    escape: onClearSelection,
    j: () => step(1),
    k: () => step(-1),
    s: () => openMenu("stage", currentId()),
    x: () => {
      const id = currentId();
      if (id) {
        onToggle(id);
      }
    },
  });
  useKeyboardShortcuts(
    { a: () => openMenu("owner", currentId()) },
    { enabled: isAdmin }
  );
}
