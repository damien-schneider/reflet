"use client";

import { useEffectEvent, useLayoutEffect } from "react";
import { closestInOrder } from "@/features/feedback/visit/closest-in-order";
import type { RequestId } from "@/features/feedback/workspace/types";
import type { LeftPage } from "@/store/requests";

interface WayBack {
  /** The link of a request, when it is on screen. */
  linkTo: (id: RequestId) => HTMLElement | null;
  /** Brings the link into view. */
  show: (link: HTMLElement) => void;
}

/**
 * Whoever comes back from a request finds the focus on it, or on what took its
 * place. `left` is the page as it was before, when that was this page.
 */
export function useWayBack(
  left: Pick<LeftPage, "openedId" | "order"> | undefined,
  { linkTo, show }: WayBack
): void {
  const comeBack = useEffectEvent(() => {
    if (!left?.openedId) {
      return;
    }
    const id = closestInOrder(
      left.order,
      left.openedId,
      (item) => linkTo(item) !== null
    );
    const link = id ? linkTo(id) : null;
    // Not when somebody is already busy with something else on the page.
    if (link && document.activeElement?.contains(link)) {
      show(link);
      link.focus({ preventScroll: true });
    }
  });
  useLayoutEffect(() => comeBack(), []);
}
