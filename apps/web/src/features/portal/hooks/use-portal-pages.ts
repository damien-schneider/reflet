"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { useEffect } from "react";
import { portalPagesAtom } from "@/store/portal";

/** Remembers which page of the portal came before this one. */
export function useTrackPages() {
  const pathname = usePathname();
  const setPages = useSetAtom(portalPagesAtom);
  useEffect(() => {
    setPages((pages) =>
      pages.now === pathname
        ? pages
        : { now: pathname, previous: pages.now || null }
    );
  }, [pathname, setPages]);
}

const opensHere = (event: MouseEvent): boolean =>
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/**
 * A link up that goes back in history when that is where somebody came from:
 * the browser then finds the filters and the row they were at.
 */
export function useWayBack(href: string) {
  const router = useRouter();
  const { previous } = useAtomValue(portalPagesAtom);
  return (event: MouseEvent) => {
    if (previous === href && opensHere(event)) {
      event.preventDefault();
      router.back();
    }
  };
}
