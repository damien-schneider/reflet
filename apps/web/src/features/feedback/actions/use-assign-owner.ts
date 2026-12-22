"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { countOf } from "@/lib/count-words";

export interface OwnerChoice {
  /** Null takes the owner away. */
  id: string | null;
  name: string;
}

interface OwnedRequest {
  _id: RequestId;
  assigneeId?: string;
}

const ownerText = (requests: readonly OwnedRequest[], owner: OwnerChoice) => {
  const what =
    requests.length === 1 ? "this" : countOf(requests.length, "request");
  return owner.id === null
    ? `Nobody owns ${what} now`
    : `${owner.name} owns ${what} now`;
};

/** Gives one or many requests an owner. Admins only, like on the server. */
export function useAssignOwner() {
  const assign = useMutation(api.feedback.triage_actions.assign);

  return async (
    requests: readonly OwnedRequest[],
    owner: OwnerChoice
  ): Promise<void> => {
    const changed = requests.filter(
      (request) => (request.assigneeId ?? null) !== owner.id
    );
    if (changed.length === 0) {
      return;
    }
    try {
      await Promise.all(
        changed.map(({ _id }) =>
          assign({ assigneeId: owner.id ?? undefined, feedbackId: _id })
        )
      );
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t change the owner. Try again.")
      );
      return;
    }
    showUndoToast({
      message: ownerText(changed, owner),
      onUndo: () =>
        Promise.all(
          changed.map(({ _id, assigneeId }) =>
            assign({ assigneeId, feedbackId: _id })
          )
        ),
    });
  };
}
