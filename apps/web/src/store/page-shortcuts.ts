import { atom } from "jotai";
import { z } from "zod";
import { browserAtom } from "@/store/tab-atom";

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

/**
 * Whether a letter on its own does something. People who speak to their
 * computer turn it off: a spoken word is a row of letters.
 */
export const singleKeysAtom = browserAtom(
  "reflet:single-keys",
  z.boolean(),
  true
);
