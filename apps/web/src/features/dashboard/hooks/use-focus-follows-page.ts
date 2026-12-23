import { useEffect, useRef } from "react";

/**
 * The link that was pressed leaves with its page and takes the focus with it.
 * Tab would start over at the rail, so the new page takes the focus, unless
 * something in it already did.
 */
export const useFocusFollowsPage = (pathname: string) => {
  const pageRef = useRef<HTMLElement>(null);
  const shownRef = useRef(pathname);

  useEffect(() => {
    if (shownRef.current === pathname) {
      return;
    }
    shownRef.current = pathname;
    if (document.activeElement === document.body) {
      pageRef.current?.focus({ preventScroll: true });
    }
  }, [pathname]);

  return pageRef;
};
