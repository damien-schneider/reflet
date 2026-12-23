import { atom } from "jotai";
import type { SupportTeam } from "@/features/support/components/desk/contact-form";

export const commandPaletteOpenAtom = atom(false);

export const createWorkspaceOpenAtom = atom(false);

/** G was pressed: the next key opens a section. */
export const goKeyArmedAtom = atom(false);

export const shortcutSheetOpenAtom = atom(false);

/** Reflet's own support while somebody writes to it: they picked this desk. */
export const refletSupportDeskAtom = atom<SupportTeam | null>(null);

/** The dialog that was chosen in the menu of a phone. */
export const afterMenuAtom = atom<{ open: () => void } | null>(null);

export const runAfterMenuAtom = atom(null, (get, set) => {
  const chosen = get(afterMenuAtom);
  set(afterMenuAtom, null);
  chosen?.open();
});
