"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { OptimisticLocalStore } from "convex/browser";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { wordFor } from "@/lib/count-words";

/** Takes the rows out at once, also when there are many of them. */
const showRemoval = (
  store: OptimisticLocalStore,
  { id }: { id: RequestId }
) => {
  const list = api.feedback.list.listByOrganization;
  for (const { args, value } of store.getAllQueries(list)) {
    if (value?.some((row) => row._id === id)) {
      store.setQuery(
        list,
        args,
        value.filter((row) => row._id !== id)
      );
    }
  }
};

const goneText = (count: number): string =>
  count === 1
    ? "Moved to the trash for 30 days"
    : `${count} requests moved to the trash for 30 days`;

/** To the trash for 30 days. Admins, and authors for their own. */
export function useTrashRequests() {
  const remove = useMutation(api.feedback.actions.remove).withOptimisticUpdate(
    showRemoval
  );
  const restore = useMutation(api.feedback.actions.restore);

  /** Resolves to whether they are gone, so a page knows if it may leave. */
  return async (requestIds: readonly RequestId[]): Promise<boolean> => {
    const settled = await Promise.allSettled(
      requestIds.map((id) => remove({ id }))
    );
    const gone = requestIds.filter(
      (_, index) => settled[index]?.status === "fulfilled"
    );
    const failure = settled.find(({ status }) => status === "rejected");
    if (failure?.status === "rejected") {
      toast.error(
        convexErrorMessage(
          failure.reason,
          wordFor(
            requestIds.length,
            "Couldn’t move the request to the trash. Try again.",
            "Couldn’t move all of them to the trash. Try again."
          )
        )
      );
    }
    if (gone.length > 0) {
      showUndoToast({
        message: goneText(gone.length),
        onUndo: () => Promise.all(gone.map((id) => restore({ id }))),
      });
    }
    return failure === undefined;
  };
}
