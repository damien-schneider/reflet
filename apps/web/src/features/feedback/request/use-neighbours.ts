"use client";

import { useAtom, useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import type { PagerSteps } from "@/features/feedback/workspace/pager";
import { usePagerKeys } from "@/features/feedback/workspace/pager";
import { requestHref } from "@/features/feedback/workspace/request-links";
import type { RequestId } from "@/features/feedback/workspace/types";
import { useListHref } from "@/features/feedback/workspace/use-list-href";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { listVisitAtom } from "@/store/requests";

export interface BackLink {
  href: string;
  label: string;
}

export interface Neighbours extends PagerSteps {
  /** The page somebody came from: all requests, unless it was the roadmap. */
  back: BackLink;
  /** Null when nobody came from the list or the roadmap. */
  position: { index: number; total: number } | null;
}

/** The roadmap as it was left, when this request was opened from it. */
function useLeftBoard(requestId: string) {
  const { board } = useAtomValue(listVisitAtom);
  return board?.seenIds.some((id) => id === requestId) ? board : undefined;
}

/** Where a request leads back to. The address may name it, or anything else. */
export function useBackLink(slug: string, requestId: string): BackLink {
  const listHref = useListHref(slug);
  const boardHref = useLeftBoard(requestId)?.href;
  return boardHref
    ? { href: boardHref, label: PAGE_NAMES["/roadmap"] }
    : { href: listHref, label: PAGE_NAMES[""] };
}

/** What was around the request on the page somebody came from. */
function useOrder(requestId: RequestId) {
  const [visit, setVisit] = useAtom(listVisitAtom);
  const board = useLeftBoard(requestId);
  const open = (openedId: RequestId) =>
    setVisit(
      board
        ? {
            ...visit,
            board: {
              ...board,
              openedId,
              seenIds: [...board.seenIds, openedId],
            },
          }
        : { href: visit.href, openedId, order: visit.order }
    );
  return { open, order: (board ?? visit).order };
}

/** The request before and after this one, in the order of where it was. */
export function useNeighbours(slug: string, requestId: RequestId): Neighbours {
  const router = useRouter();
  const back = useBackLink(slug, requestId);
  const { open, order } = useOrder(requestId);
  const index = order.indexOf(requestId);
  const isListed = index !== -1 && order.length > 1;

  const goTo = (id: RequestId | undefined) =>
    id
      ? () => {
          open(id);
          router.replace(requestHref(slug, id));
        }
      : undefined;

  return {
    back,
    goNext: isListed ? goTo(order[index + 1]) : undefined,
    goPrevious: isListed && index > 0 ? goTo(order[index - 1]) : undefined,
    position: isListed ? { index: index + 1, total: order.length } : null,
  };
}

/** J and K walk on, Escape goes back to where somebody came from. */
export function useNeighbourKeys({
  back,
  goNext,
  goPrevious,
}: Neighbours): void {
  const router = useRouter();
  usePagerKeys({ goNext, goPrevious });
  useKeyboardShortcuts({ escape: () => router.push(back.href) });
}
