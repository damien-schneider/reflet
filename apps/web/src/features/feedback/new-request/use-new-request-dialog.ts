"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useHotkeys } from "react-hotkeys-hook";
import { PAGE_KEYS } from "@/features/feedback/workspace/page-keys";

const PARAM = "new";

interface NewRequestDialogState {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  show: () => void;
}

/** `?new=1` opens the dialog, so a link from anywhere can. N does too. */
export function useNewRequestDialog(): NewRequestDialogState {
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
  useHotkeys("n", show, PAGE_KEYS);
  return { isOpen: searchParams.get(PARAM) === "1", setIsOpen, show };
}
