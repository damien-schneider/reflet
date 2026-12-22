"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

export type TrashedRequest = FunctionReturnType<
  typeof api.feedback.trash.listDeleted
>[number];

const restoredText = ({ publication, title }: TrashedRequest): string =>
  publication === "rejected"
    ? `“${title}” waits for review again.`
    : `“${title}” is back in your requests.`;

export function useTrashActions() {
  const restore = useMutation(api.feedback.actions.restore);
  const remove = useMutation(api.feedback.actions.remove);
  const setState = useMutation(api.feedback.publication.setState);
  const deleteForever = useMutation(api.feedback.trash.permanentlyDelete);
  const [busyId, setBusyId] = useState<RequestId | null>(null);

  const run = async (
    requestId: RequestId,
    action: () => Promise<unknown>,
    problem: string
  ): Promise<boolean> => {
    try {
      await withPending(
        (isBusy) => setBusyId(isBusy ? requestId : null),
        action
      );
      return true;
    } catch (error) {
      toast.error(convexErrorMessage(error, problem));
      return false;
    }
  };

  return {
    busyId,
    deleteForever: ({ _id }: TrashedRequest) =>
      run(
        _id,
        () => deleteForever({ id: _id }),
        "Couldn’t delete the request. Try again."
      ),
    putBack: async (request: TrashedRequest) => {
      const { _id: id, publication } = request;
      const isBack = await run(
        id,
        () => restore({ id }),
        "Couldn’t restore the request. Try again."
      );
      if (isBack) {
        showUndoToast({
          message: restoredText(request),
          onUndo: () =>
            publication === "rejected"
              ? setState({ feedbackId: id, state: "rejected" })
              : remove({ id }),
        });
      }
    },
  };
}
