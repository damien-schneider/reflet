"use client";

import { useAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useHotkeys } from "react-hotkeys-hook";
import { isInPopup } from "@/features/feedback/workspace/page-keys";
import type { PagerSteps } from "@/features/feedback/workspace/pager";
import { usePagerKeys } from "@/features/feedback/workspace/pager";
import {
  requestHref,
  requestsHref,
} from "@/features/feedback/workspace/request-links";
import type { RequestId } from "@/features/feedback/workspace/types";
import { listVisitAtom } from "@/store/requests";

export interface Neighbours extends PagerSteps {
  backHref: string;
  /** Null when nobody came from the list. */
  position: { index: number; total: number } | null;
}

/** The request before and after this one, in the order of the list. */
export function useNeighbours(slug: string, requestId: RequestId): Neighbours {
  const router = useRouter();
  const [visit, setVisit] = useAtom(listVisitAtom);
  const { href, order } = visit;
  const index = order.indexOf(requestId);
  const isListed = index !== -1 && order.length > 1;

  const goTo = (id: RequestId | undefined) =>
    id
      ? () => {
          setVisit({ ...visit, openedId: id });
          router.replace(requestHref(slug, id));
        }
      : undefined;

  return {
    backHref: href ?? requestsHref(slug),
    goNext: isListed ? goTo(order[index + 1]) : undefined,
    goPrevious: isListed && index > 0 ? goTo(order[index - 1]) : undefined,
    position: isListed ? { index: index + 1, total: order.length } : null,
  };
}

/** J and K walk on, Escape goes back to the list. */
export function useNeighbourKeys({
  backHref,
  goNext,
  goPrevious,
}: Neighbours): void {
  const router = useRouter();
  usePagerKeys({ goNext, goPrevious });
  useHotkeys("escape", () => router.push(backHref), {
    ignoreEventWhen: isInPopup,
  });
}
