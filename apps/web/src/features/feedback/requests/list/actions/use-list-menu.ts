"use client";

import { useState } from "react";
import type { RequestId } from "@/features/feedback/workspace/types";

export type ListMenuKind = "owner" | "stage";

/** A row, or the bar that acts on every selected request. */
type MenuPlace = RequestId | "selection";

/** One menu of the list is open at a time, also when a key opened it. */
export function useListMenu() {
  const [openMenu, setOpenMenu] = useState<{
    at: MenuPlace;
    kind: ListMenuKind;
  } | null>(null);
  const showMenu = (at: MenuPlace, kind: ListMenuKind) =>
    setOpenMenu({ at, kind });
  return {
    /** What a stage or owner menu needs to be opened from elsewhere. */
    menuAt: (at: MenuPlace, kind: ListMenuKind) => ({
      onOpenChange: (isOpen: boolean) =>
        isOpen ? showMenu(at, kind) : setOpenMenu(null),
      open: openMenu?.at === at && openMenu.kind === kind,
    }),
    showMenu,
  };
}
