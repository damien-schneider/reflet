"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { PublicationState } from "@reflet/backend/convex/feedback/property_values";
import { publicationState } from "@reflet/backend/convex/feedback/property_values";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface PublishedRequest {
  _id: RequestId;
  isApproved: boolean;
  isInternal?: boolean;
  publicationRejectedAt?: number;
}

/** Who can see it, in the words the product uses everywhere. */
export const AUDIENCE_LABELS: Record<PublicationState, string> = {
  approved: "Everyone",
  internal: "Only your team",
  pending: "Waiting for approval",
  rejected: "Not published",
};

/** Rejecting sends a request to the trash, so it lives in the review only. */
export const AUDIENCE_CHOICES = ["approved", "internal", "pending"] as const;

const CHANGED: Record<PublicationState, string> = {
  approved: "Everyone can see it now",
  internal: "Only your team sees it now",
  pending: "It waits for approval again",
  rejected: "Rejected and moved to the trash",
};

/** Who can see a request. Admins only, like on the server. */
export function useChangeAudience() {
  const setState = useMutation(api.feedback.publication.setState);

  return async (
    requests: readonly PublishedRequest[],
    state: PublicationState
  ): Promise<void> => {
    const changed = requests.filter(
      (request) => publicationState(request) !== state
    );
    if (changed.length === 0) {
      return;
    }
    try {
      await Promise.all(
        changed.map(({ _id }) => setState({ feedbackId: _id, state }))
      );
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t change who can see it. Try again.")
      );
      return;
    }
    showUndoToast({
      message:
        changed.length === 1
          ? CHANGED[state]
          : `${changed.length} requests changed: ${AUDIENCE_LABELS[state].toLowerCase()}`,
      onUndo: () =>
        Promise.all(
          changed.map((request) =>
            setState({
              feedbackId: request._id,
              state: publicationState(request),
            })
          )
        ),
    });
  };
}
