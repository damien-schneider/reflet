"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Pinned requests lead their group, on the portal too. Admins only. */
export function usePinRequest() {
  const togglePin = useMutation(api.feedback.actions.togglePin);
  return async ({
    _id,
    isPinned,
  }: {
    _id: RequestId;
    isPinned?: boolean;
  }): Promise<void> => {
    try {
      await togglePin({ id: _id });
      toast.success(isPinned ? "Unpinned" : "Pinned to the top");
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t pin the request. Try again.")
      );
    }
  };
}
