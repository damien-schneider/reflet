import { atom } from "jotai";

export const authDialogOpenAtom = atom(false);

/** Why the dialog asks, e.g. "Sign in to vote." */
export const authDialogMessageAtom = atom<string | null>(null);

export const openAuthDialogAtom = atom(
  null,
  (_get, set, options?: { message?: string }) => {
    set(authDialogMessageAtom, options?.message ?? null);
    set(authDialogOpenAtom, true);
  }
);

export const closeAuthDialogAtom = atom(null, (_get, set) => {
  set(authDialogOpenAtom, false);
  set(authDialogMessageAtom, null);
});
