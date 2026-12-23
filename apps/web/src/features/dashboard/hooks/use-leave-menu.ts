import { useSidebar } from "@ctrl-ui/react/ui/sidebar";
import { useSetAtom } from "jotai";
import { useEffect } from "react";
import { afterMenuAtom, runAfterMenuAtom } from "@/store/dashboard-atoms";

/**
 * Leaves the menu for a dialog. The sheet of a phone gives the focus back to
 * its button when it closes, so the dialog waits until the sheet is gone. It
 * would lose the field somebody is about to type in.
 */
export const useLeaveMenu = () => {
  const { isMobile, setOpenMobile } = useSidebar();
  const setAfterMenu = useSetAtom(afterMenuAtom);
  return (open: () => void): void => {
    if (!isMobile) {
      open();
      return;
    }
    setAfterMenu({ open });
    setOpenMobile(false);
  };
};

/** Belongs to what the sheet of a phone holds, which goes when the sheet does. */
export const useOpenAfterMenu = (): void => {
  const runAfterMenu = useSetAtom(runAfterMenuAtom);
  useEffect(() => runAfterMenu, [runAfterMenu]);
};
