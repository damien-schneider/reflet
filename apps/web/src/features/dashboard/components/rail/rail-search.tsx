"use client";

import { useSetAtom } from "jotai";
import { RailTile } from "@/features/dashboard/components/rail/tile/rail-tile";
import { useModifierKeyLabel } from "@/hooks/use-modifier-key-label";
import { commandPaletteOpenAtom } from "@/store/dashboard-atoms";

export function RailSearch() {
  const setOpen = useSetAtom(commandPaletteOpenAtom);
  const modifier = useModifierKeyLabel();

  return (
    <RailTile
      aria-haspopup="dialog"
      aria-keyshortcuts="Meta+K Control+K"
      icon="search"
      keys={`${modifier} K`}
      label="Search"
      onClick={() => setOpen(true)}
    />
  );
}
