"use client";

import { useState } from "react";

/**
 * The record a dialog changes. The page owns it and not the row, because a
 * teammate may move or delete the record while someone is still typing: the
 * dialog then keeps the last version it saw, and saving tells what happened.
 */
export function useOpenRecord<Item extends { _id: string }>(
  items: readonly Item[]
) {
  const [isOpen, setIsOpen] = useState(false);
  const [lastSeen, setLastSeen] = useState<Item | null>(null);
  const live = items.find(({ _id }) => _id === lastSeen?._id);
  if (live && live !== lastSeen) {
    setLastSeen(live);
  }
  return {
    isOpen,
    onOpenChange: setIsOpen,
    open: (item: Item) => {
      setLastSeen(item);
      setIsOpen(true);
    },
    /** Stays while the dialog closes, so its title does not change on the way. */
    record: live ?? lastSeen,
  };
}

export type OpenRecord<Item extends { _id: string }> = ReturnType<
  typeof useOpenRecord<Item>
>;
