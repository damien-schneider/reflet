"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { OptimisticLocalStore } from "convex/browser";
import { useMutation } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { ConvexError } from "convex/values";
import { showUndoToast } from "@/components/state/undo-toast";
import { movedText } from "@/features/feedback/actions/moved-text";
import type { BoardRequest } from "@/features/roadmap/lib/board";
import type { Move } from "@/features/roadmap/lib/drag/move";
import { applyMove } from "@/features/roadmap/lib/drag/move";

type MoveArgs = FunctionArgs<typeof api.feedback.roadmap_moves.moveOnRoadmap>;

/** Shows the card in its new place in every list that holds it. */
function moveInLocalLists(store: OptimisticLocalStore, args: MoveArgs) {
  const { organizationStatusId, ...move } = args;
  const stage = store
    .getAllQueries(api.organizations.statuses.list)
    .flatMap(({ value }) => value ?? [])
    .find(({ _id }) => _id === organizationStatusId);
  if (!stage) {
    return;
  }
  for (const list of store.getAllQueries(
    api.feedback.list.listByOrganization
  )) {
    if (list.value?.some(({ _id }) => _id === move.feedbackId)) {
      store.setQuery(
        api.feedback.list.listByOrganization,
        list.args,
        applyMove(list.value, { ...move, stage })
      );
    }
  }
}

const serverReason = (error: unknown): string | undefined =>
  error instanceof ConvexError && typeof error.data === "string"
    ? error.data
    : undefined;

/** Moves a card at once, offers the way back, and puts it back on failure. */
export function useMoveRequest() {
  const moveOnRoadmap = useMutation(
    api.feedback.roadmap_moves.moveOnRoadmap
  ).withOptimisticUpdate(moveInLocalLists);

  return async (
    request: Pick<BoardRequest, "_id" | "title">,
    { stage, ...neighbours }: Omit<Move, "feedbackId">
  ): Promise<void> => {
    try {
      const { moved, notifies, undo } = await moveOnRoadmap({
        ...neighbours,
        feedbackId: request._id,
        organizationStatusId: stage._id,
      });
      if (moved && undo) {
        showUndoToast({
          message: movedText(stage, [notifies]),
          onUndo: () => moveOnRoadmap(undo),
        });
      }
    } catch (error) {
      toast.error(`Couldn’t move “${request.title}”. It’s back where it was.`, {
        description: serverReason(error),
      });
    }
  };
}

export type MoveRequest = ReturnType<typeof useMoveRequest>;
