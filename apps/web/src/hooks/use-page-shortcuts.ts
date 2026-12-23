import { useSetAtom } from "jotai";
import { useEffect } from "react";
import type { ShortcutGroup } from "@/store/page-shortcuts";
import { pageShortcutsAtom } from "@/store/page-shortcuts";

/**
 * Lists the keys of a page on the "?" sheet while the page is open. The page
 * still listens for them itself. Pass a constant from outside the component,
 * or a group made from plain values, which the React Compiler keeps.
 */
export const usePageShortcuts = (group: ShortcutGroup): void => {
  const setGroups = useSetAtom(pageShortcutsAtom);
  useEffect(() => {
    setGroups((groups) => [...groups, group]);
    return () =>
      setGroups((groups) => groups.filter((candidate) => candidate !== group));
  }, [group, setGroups]);
};
