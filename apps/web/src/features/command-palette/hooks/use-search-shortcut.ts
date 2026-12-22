"use client";

import { useSetAtom } from "jotai";
import { useEffect } from "react";
import { commandPaletteOpenAtom } from "@/store/dashboard-atoms";

/** Cmd or Ctrl and K, from anywhere, also while typing. */
export const useSearchShortcut = (): void => {
  const setOpen = useSetAtom(commandPaletteOpenAtom);

  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      const hasModifier = event.metaKey || event.ctrlKey;
      if (hasModifier && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((isOpen) => !isOpen);
      }
    };
    document.addEventListener("keydown", toggle);
    return () => document.removeEventListener("keydown", toggle);
  }, [setOpen]);
};
