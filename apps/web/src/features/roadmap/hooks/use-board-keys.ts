"use client";

import { useAtomValue, useSetAtom } from "jotai";
import type { KeyboardEvent } from "react";
import type { MoveRequest } from "@/features/roadmap/hooks/use-move-request";
import type { Lane } from "@/features/roadmap/lib/board";
import type { KeyboardMove } from "@/features/roadmap/lib/board-keys";
import {
  cardTowards,
  directionOf,
  moveTowards,
  stageForDigit,
} from "@/features/roadmap/lib/board-keys";
import { followedRequestIdAtom, liftedRequestIdAtom } from "@/store/roadmap";

const cardById = (board: HTMLElement, id: string) =>
  [...board.querySelectorAll<HTMLElement>("[data-card]")].find(
    (card) => card.dataset.card === id
  );

/** The card the key is for. Typing in a field and open menus are not. */
function cardOf({ currentTarget, target }: KeyboardEvent<HTMLElement>) {
  if (
    !(target instanceof HTMLElement && currentTarget.contains(target)) ||
    target.closest("input, textarea, [contenteditable]")
  ) {
    return null;
  }
  return target.closest<HTMLElement>("[data-card]");
}

/**
 * On a card the arrows look around, Shift and an arrow moves it, a number
 * sends it to that stage and M lists the stages.
 */
export function useBoardKeys(
  lanes: readonly Lane[],
  move: MoveRequest,
  canMove: boolean
) {
  const isDragging = useAtomValue(liftedRequestIdAtom) !== null;
  const follow = useSetAtom(followedRequestIdAtom);

  const moveCard = (cardId: string, to: KeyboardMove | null) => {
    const request = lanes
      .flatMap(({ requests }) => requests)
      .find(({ _id }) => _id === cardId);
    if (request && to) {
      follow(request._id);
      move(request, to);
    }
  };

  return (event: KeyboardEvent<HTMLElement>) => {
    const card = cardOf(event);
    const cardId = card?.dataset.card;
    if (!(card && cardId) || isDragging || event.metaKey || event.ctrlKey) {
      return;
    }
    const direction = directionOf(event.key);
    if (direction && !event.shiftKey) {
      event.preventDefault();
      const next = cardTowards(lanes, cardId, direction);
      const nextCard = next && cardById(event.currentTarget, next);
      nextCard?.querySelector("a")?.focus();
      return;
    }
    if (!canMove) {
      return;
    }
    const stage = stageForDigit(lanes, event.key);
    if (direction) {
      event.preventDefault();
      moveCard(cardId, moveTowards(lanes, cardId, direction));
    } else if (stage) {
      moveCard(cardId, { stage });
    } else if (event.key === "m") {
      event.preventDefault();
      card.querySelector<HTMLElement>("[data-move]")?.click();
    }
  };
}
