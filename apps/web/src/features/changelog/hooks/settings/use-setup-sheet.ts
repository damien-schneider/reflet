"use client";

import { usePathname, useSearchParams } from "next/navigation";

const PARAM = "setup";

/** The steps have an address, so an empty changelog can send people there. */
export function useSetupSheet() {
  const pathname = usePathname() ?? "";
  const params = useSearchParams();

  return {
    isOpen: params.has(PARAM),
    setIsOpen: (isOpen: boolean) => {
      const next = new URLSearchParams(params);
      if (isOpen) {
        next.set(PARAM, "1");
      } else {
        next.delete(PARAM);
      }
      const query = next.toString();
      window.history.replaceState(
        null,
        "",
        query ? `${pathname}?${query}` : pathname
      );
    },
  };
}
