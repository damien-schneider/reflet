"use client";

import type { FocusEvent } from "react";
import { useLayoutEffect, useRef } from "react";
import {
  goToRow,
  rowAround,
  rowsOnScreen,
} from "@/features/feedback/requests/list/rows-on-screen";
import { closestInOrder } from "@/features/feedback/visit/closest-in-order";
import type { RequestId } from "@/features/feedback/workspace/types";
import { hasLostFocus } from "@/lib/typing-target";

interface Place {
  /** A change was made from a menu that may still be closing. */
  isActing: boolean;
  /** Whether the focus was in the list or in one of its menus. */
  isHere: boolean;
  row: HTMLElement | null;
  /** Every row there was, in order. */
  rows: readonly HTMLElement[];
}

const NOWHERE: Place = { isActing: false, isHere: false, row: null, rows: [] };

export interface KeptPlace {
  /** To the last of these rows that is on screen, or what took its place. */
  goTo: (ids: readonly RequestId[]) => void;
  /** Before a change that may take these rows off the list. */
  hold: (ids: readonly RequestId[]) => void;
}

/**
 * A row that leaves the list takes the focus with it, and J and Tab would start
 * over at the top. The row that takes its place gets the focus, or the list
 * when none is left. Somebody who is anywhere else by then stays there.
 */
export function useKeptPlace() {
  const listRef = useRef<HTMLDivElement>(null);
  const place = useRef(NOWHERE);

  const keep = (row: HTMLElement | undefined | null) => {
    if (row) {
      place.current = { ...place.current, row, rows: rowsOnScreen() };
    }
  };
  const keepLastOf = (ids: readonly RequestId[]) =>
    keep(
      rowsOnScreen()
        .filter(({ dataset }) => ids.some((id) => id === dataset.requestId))
        .at(-1)
    );
  const goBack = () => {
    const { row, rows } = place.current;
    const next =
      row && closestInOrder(rows, row, ({ isConnected }) => isConnected);
    if (next) {
      goToRow(next);
    } else {
      listRef.current?.focus({ preventScroll: true });
    }
  };

  // Before the popup that closes looks for a place to put the focus.
  useLayoutEffect(() => {
    const { isActing, isHere, row } = place.current;
    const isGone = row !== null && !row.isConnected;
    const isLost =
      document.activeElement === document.body ||
      (isActing && isGone && hasLostFocus());
    if (isHere && isLost) {
      goBack();
    }
  });

  const keptPlace: KeptPlace = {
    goTo: (ids) => {
      keepLastOf(ids);
      goBack();
    },
    hold: (ids) => {
      keepLastOf(ids);
      place.current = { ...place.current, isActing: true };
    },
  };
  return {
    keptPlace,
    listProps: {
      // A window that loses the focus keeps the element that had it.
      onBlur: ({ target }: FocusEvent) => {
        place.current = {
          ...place.current,
          isHere: document.activeElement === target,
        };
      },
      onFocus: ({ currentTarget, target }: FocusEvent) => {
        const isInMenu = !currentTarget.contains(target);
        place.current = {
          ...place.current,
          isActing: isInMenu && place.current.isActing,
          isHere: true,
        };
        keep(rowAround(target));
      },
      ref: listRef,
    },
  };
}
