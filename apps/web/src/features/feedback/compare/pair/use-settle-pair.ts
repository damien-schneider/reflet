"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type {
  Comparison,
  MergeDirection,
} from "@/features/feedback/compare/pair/merge-direction";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Both answers to "Are these the same request?". Each says if it went through. */
export function useSettlePair({ pairId }: Pick<Comparison, "pairId">) {
  const mergeFeedback = useMutation(api.duplicates.merge.mergeFeedback);
  const undoMerge = useMutation(api.duplicates.merge.undoMerge);
  const resolve = useMutation(api.duplicates.merge.resolveDuplicate);
  const reopen = useMutation(api.duplicates.merge.reopenDuplicate);

  const merge = async ({ moves, stays }: MergeDirection): Promise<boolean> => {
    try {
      const mergeId = await mergeFeedback({
        pairId: pairId ?? undefined,
        sourceFeedbackId: moves._id,
        targetFeedbackId: stays._id,
      });
      showUndoToast({
        message: `Merged into “${stays.title}”`,
        onUndo: () => undoMerge({ mergeId }),
      });
      return true;
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t merge the requests. Try again.")
      );
      return false;
    }
  };

  /** Two that somebody picked by hand were never paired: nothing to record. */
  const keepSeparate = async (): Promise<boolean> => {
    if (!pairId) {
      return true;
    }
    try {
      await resolve({ action: "reject", pairId });
      showUndoToast({
        message: "Kept separate. Reflet won’t pair them again.",
        onUndo: () => reopen({ pairId }),
      });
      return true;
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t save your answer. Try again.")
      );
      return false;
    }
  };

  return { keepSeparate, merge };
}
