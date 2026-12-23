"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

const PARAM = "new";

interface NewRequestDialogState {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  show: () => void;
}

/** `?new=1` opens the dialog, so a link from anywhere can. N does too. */
export function useNewRequestDialog(canWrite = true): NewRequestDialogState {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const setIsOpen = (isOpen: boolean) => {
    const params = new URLSearchParams(window.location.search);
    if (isOpen) {
      params.set(PARAM, "1");
    } else {
      params.delete(PARAM);
    }
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      query ? `${pathname}?${query}` : pathname
    );
  };
  const show = () => setIsOpen(true);
  useKeyboardShortcuts({ n: show }, { enabled: canWrite });
  return {
    isOpen: canWrite && searchParams.get(PARAM) === "1",
    setIsOpen,
    show,
  };
}
