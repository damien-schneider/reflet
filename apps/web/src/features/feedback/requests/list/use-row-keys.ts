"use client";

import type { ListMenuKind } from "@/features/feedback/requests/list/actions/use-list-menu";
import { LIST_SHORTCUTS } from "@/features/feedback/workspace/shortcut-lists";
import type { RequestId } from "@/features/feedback/workspace/types";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";

const ROW = "[data-request-id]";
const LINK = "[data-request-link]";

const linksOnScreen = (): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>(LINK));

/** The row with the focus, or else the one under the pointer. */
const currentRow = (): HTMLElement | null =>
  document.activeElement?.closest<HTMLElement>(ROW) ??
  document.querySelector<HTMLElement>(`${ROW}:hover`);

const step = (by: 1 | -1) => {
  const links = linksOnScreen();
  const from = currentRow()?.querySelector<HTMLElement>(LINK);
  const index = from ? links.indexOf(from) + by : 0;
  const link = links[Math.min(Math.max(index, 0), links.length - 1)];
  link?.focus({ preventScroll: true });
  link?.closest(ROW)?.scrollIntoView({ block: "nearest" });
};

/** From a bar that is about to go, back to the row somebody worked on. */
export const focusRow = (id: RequestId): void => {
  if (!document.activeElement?.closest(ROW)) {
    document
      .querySelector<HTMLElement>(`[data-request-id="${id}"] ${LINK}`)
      ?.focus({ preventScroll: true });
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
