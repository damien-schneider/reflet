"use client";

import { useHotkeys } from "react-hotkeys-hook";
import { isInPopup, PAGE_KEYS } from "@/features/feedback/workspace/page-keys";
import { LIST_SHORTCUTS } from "@/features/feedback/workspace/shortcut-lists";
import type { RequestId } from "@/features/feedback/workspace/types";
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
  /** Undefined where only admins may choose. */
  onOwner?: (id: RequestId) => void;
  onStage: (id: RequestId) => void;
  onToggle: (id: RequestId) => void;
}

/** J and K walk the rows, S, A and X act on the row you are on. */
export function useRowKeys(
  rows: readonly { _id: RequestId }[],
  handlers: RowKeyHandlers
) {
  const onCurrentRow = (act: ((id: RequestId) => void) | undefined) => {
    const id = currentRow()?.dataset.requestId;
    const row = rows.find((candidate) => candidate._id === id);
    if (row) {
      act?.(row._id);
    }
  };
  usePageShortcuts(LIST_SHORTCUTS[handlers.onOwner ? "admin" : "member"]);
  useHotkeys("j", () => step(1), PAGE_KEYS);
  useHotkeys("k", () => step(-1), PAGE_KEYS);
  useHotkeys("s", () => onCurrentRow(handlers.onStage), PAGE_KEYS);
  useHotkeys("a", () => onCurrentRow(handlers.onOwner), PAGE_KEYS);
  useHotkeys("x", () => onCurrentRow(handlers.onToggle), PAGE_KEYS);
  useHotkeys("escape", handlers.onClearSelection, {
    ignoreEventWhen: isInPopup,
  });
}
