"use client";

import { useAtom } from "jotai";
import { useRouter } from "next/navigation";
import type { PagerSteps } from "@/features/feedback/workspace/pager";
import { usePagerKeys } from "@/features/feedback/workspace/pager";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type { RequestId } from "@/features/feedback/workspace/types";
import { useListHref } from "@/features/feedback/workspace/use-list-href";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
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
  const backHref = useListHref(slug);
  const { order } = visit;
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
    backHref,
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
  useKeyboardShortcuts({ escape: () => router.push(backHref) });
}
