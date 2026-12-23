"use client";

import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useEffect } from "react";
import { closestInOrder } from "@/features/feedback/visit/closest-in-order";
import { useWayBack } from "@/features/feedback/visit/use-way-back";
import type { BoardRequest, Lane } from "@/features/roadmap/lib/board";
import { listVisitAtom } from "@/store/requests";

type RequestId = BoardRequest["_id"];

const VIEWPORT = "[data-scroll-area-viewport]";

/** What scrolls down: each column, by its stage, and the page around them. */
const viewports = (): [name: string, viewport: Element][] => {
  const lanes = Array.from(
    document.querySelectorAll<HTMLElement>("[data-stage-id]")
  );
  const board = lanes[0]?.closest(VIEWPORT);
  const boxes: [string, Element | null | undefined][] = [
    ["page", board?.parentElement?.closest(VIEWPORT)],
    ...lanes.map((lane): [string, Element | null] => [
      lane.dataset.stageId ?? "",
      lane.querySelector(VIEWPORT),
    ]),
  ];
  return boxes.flatMap(([name, box]) => (box ? [[name, box]] : []));
};

/** Opening a card keeps the board as it is, for the way back and J and K. */
export function useOpenCard(lane: Lane): (id: RequestId) => void {
  const setVisit = useSetAtom(listVisitAtom);
  return (openedId) =>
    setVisit((visit) => ({
      ...visit,
      board: {
        href: `${window.location.pathname}${window.location.search}`,
        openedId,
        order: lane.requests.map(({ _id }) => _id),
        seenIds: [...(visit.board?.seenIds ?? []), openedId],
        tops: Object.fromEntries(
          viewports().map(([name, { scrollTop }]) => [name, scrollTop])
        ),
      },
    }));
}

/** The place in a lane of the card somebody comes back to, or -1. */
export function useReturnIndex({ requests }: Lane): number {
  const { board } = useAtomValue(listVisitAtom);
  if (!board?.openedId) {
    return -1;
  }
  const ids = requests.map(({ _id }) => _id);
  const id = closestInOrder(board.order, board.openedId, (item) =>
    ids.includes(item)
  );
  return id ? ids.indexOf(id) : -1;
}

/** The board stands where it was, and the card has the focus. Once. */
export function useReturnToCard(): void {
  const [{ board }, setVisit] = useAtom(listVisitAtom);
  useWayBack(board, {
    linkTo: (id) => document.querySelector(`[data-card="${id}"] a`),
    show: (link) => {
      for (const [name, viewport] of viewports()) {
        viewport.scrollTop = board?.tops[name] ?? 0;
      }
      // Somebody who walked on with J may be further down by now.
      link.closest("[data-card]")?.scrollIntoView({ block: "nearest" });
    },
  });
  useEffect(() => {
    setVisit((visit) =>
      visit.board
        ? { ...visit, board: { ...visit.board, openedId: null } }
        : visit
    );
  }, [setVisit]);
}
