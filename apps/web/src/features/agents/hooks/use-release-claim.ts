"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { convexErrorMessage } from "@/lib/convex-error-message";

export function useReleaseClaim() {
  const releaseClaim = useMutation(api.feedback.agent_work.releaseClaim);
  return async (feedbackId: Id<"feedback">) => {
    try {
      const wasHeld = await releaseClaim({ feedbackId });
      toast.success(
        wasHeld
          ? "Released. The request is back in the queue."
          : "Nobody held it anymore"
      );
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t release the request. Try again.")
      );
    }
  };
}
