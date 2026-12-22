import { atom } from "jotai";

export const commandPaletteOpenAtom = atom(false);

export const createWorkspaceOpenAtom = atom(false);

/** G was pressed: the next key opens a section. */
export const goKeyArmedAtom = atom(false);

export const shortcutSheetOpenAtom = atom(false);

/** The conversation with Reflet's own support. */
export const refletSupportOpenAtom = atom(false);
