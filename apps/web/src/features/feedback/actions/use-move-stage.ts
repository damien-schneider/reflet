"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { OptimisticLocalStore } from "convex/browser";
import { useMutation } from "convex/react";
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import { showUndoToast } from "@/components/state/undo-toast";
import type { RequestId, Stage } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { countOf, countText } from "@/lib/count-words";

const move = api.feedback.roadmap_moves.moveOnRoadmap;

type MoveArgs = FunctionArgs<typeof move>;
type MoveResult = FunctionReturnType<typeof move>;

const findStage = (
  store: OptimisticLocalStore,
  stageId: MoveArgs["organizationStatusId"]
): Stage | undefined =>
  store
    .getAllQueries(api.organizations.statuses.list)
    .flatMap(({ value }) => value ?? [])
    .find((stage) => stage._id === stageId);

/** Shows the new stage in the list and on the page before the server answers. */
const showMove = (
  store: OptimisticLocalStore,
  { feedbackId, organizationStatusId }: MoveArgs
) => {
  const stage = findStage(store, organizationStatusId);
  if (!stage) {
    return;
  }
  const moved = {
    organizationStatus: stage,
    organizationStatusId,
    status: stage.semanticStatus,
  };
  for (const { args, value } of store.getAllQueries(
    api.feedback.list.listByOrganization
  )) {
    if (value?.some((row) => row._id === feedbackId)) {
      store.setQuery(
        api.feedback.list.listByOrganization,
        args,
        value.map((row) =>
          row._id === feedbackId ? { ...row, ...moved } : row
        )
      );
    }
  }
  const detail = store.getQuery(api.feedback.queries.get, { id: feedbackId });
  if (detail) {
    store.setQuery(
      api.feedback.queries.get,
      { id: feedbackId },
      { ...detail, ...moved }
    );
  }
};

/** The person who hears about it a few seconds from now, if anybody does. */
const whoHears = (results: readonly MoveResult[]): string => {
  const told = results.flatMap(({ notifies }) => (notifies ? [notifies] : []));
  if (told.length === 0) {
    return "";
  }
  return told.length === 1
    ? ` ${told[0]?.name ?? "The author"} gets a notification.`
    : ` ${told.length} people get a notification.`;
};

const movedText = (results: readonly MoveResult[], stage: Stage): string => {
  const subject =
    results.length === 1 ? "Moved" : `${countText(results.length)} moved`;
  return `${subject} to ${stage.name}.${whoHears(results)}`;
};

const reasonOf = (results: readonly PromiseSettledResult<unknown>[]) =>
  results.find((result) => result.status === "rejected")?.reason;

export function useMoveStage() {
  const moveOnRoadmap = useMutation(move).withOptimisticUpdate(showMove);

  /** Moves one or many, says who hears about it and offers a way back. */
  return async (
    requestIds: readonly RequestId[],
    stage: Stage
  ): Promise<void> => {
    const settled = await Promise.allSettled(
      requestIds.map((feedbackId) =>
        moveOnRoadmap({ feedbackId, organizationStatusId: stage._id })
      )
    );
    const moved = settled.flatMap((result) =>
      result.status === "fulfilled" && result.value.moved ? [result.value] : []
    );
    const failed = settled.filter((result) => result.status === "rejected");
    if (failed.length > 0) {
      const count = countOf(failed.length, "request");
      toast.error(
        convexErrorMessage(
          reasonOf(settled),
          `Couldn’t move ${count}. Try again.`
        )
      );
    }
    if (moved.length === 0) {
      return;
    }
    const waysBack = moved.flatMap(({ undo }) => (undo ? [undo] : []));
    const message = movedText(moved, stage);
    if (waysBack.length === 0) {
      toast.success(message);
      return;
    }
    showUndoToast({
      message,
      onUndo: () => Promise.all(waysBack.map((undo) => moveOnRoadmap(undo))),
    });
  };
}
