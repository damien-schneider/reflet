"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Followers hear when the team replies and when a release ships it. */
export function useFollow(feedbackId: RequestId) {
  const isFollowing =
    useQuery(api.feedback.subscriptions.isSubscribed, { feedbackId }) ?? false;
  const toggle = useMutation(api.feedback.subscriptions.toggle);
  const toggleFollow = async () => {
    try {
      const { subscribed } = await toggle({ feedbackId });
      toast.success(
        subscribed
          ? "You follow it. You hear about replies and the release."
          : "You don’t follow it anymore"
      );
    } catch (error) {
      toast.error(
        convexErrorMessage(
          error,
          "Couldn’t change whether you follow it. Try again."
        )
      );
    }
  };
  return { isFollowing, toggleFollow };
}
