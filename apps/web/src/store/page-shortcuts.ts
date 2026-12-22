import { atom } from "jotai";

export interface Shortcut {
  /** Pressed one after the other, or any of them with `or`. */
  keys: readonly string[];
  label: string;
  /** How the keys go together. "after" when left out. */
  link?: "after" | "or" | "with";
}

export interface ShortcutGroup {
  shortcuts: readonly Shortcut[];
  title: string;
}

/** What the open page listens to, for the "?" sheet. */
export const pageShortcutsAtom = atom<readonly ShortcutGroup[]>([]);
