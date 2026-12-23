"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { RequestId } from "@/features/feedback/workspace/types";
import { useSideQuery } from "@/hooks/use-side-query";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** Followers hear when the team replies and when a release ships it. */
export function useFollow(feedbackId: RequestId) {
  const { askAgain, data } = useSideQuery(
    api.feedback.subscriptions.isSubscribed,
    { feedbackId }
  );
  const isFollowing = data ?? false;
  const follow = useMutation(api.feedback.subscriptions.toggle);
  const toggleFollow = async () => {
    try {
      const { subscribed } = await follow({
        feedbackId,
        shouldFollow: !isFollowing,
      });
      askAgain();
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
  return { isFollowing, isKnown: data !== undefined, toggleFollow };
}
