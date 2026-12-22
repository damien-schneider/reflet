"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { WrittenForRequest } from "@/features/changelog/lib/editor/announcement";
import { convexErrorMessage } from "@/lib/convex-error-message";

interface UseWrittenForOptions {
  releaseId: Id<"releases"> | null;
  /** Linking to a release that does not exist yet creates it. */
  saveRelease: () => Promise<Id<"releases">>;
}

/** The requests a release answers. */
export function useWrittenFor({
  releaseId,
  saveRelease,
}: UseWrittenForOptions) {
  const requests = useQuery(
    api.changelog.releases.written_for.forRelease,
    releaseId ? { releaseId } : "skip"
  );
  const linkFeedback = useMutation(api.changelog.feedback_links.linkFeedback);
  const unlinkFeedback = useMutation(
    api.changelog.feedback_links.unlinkFeedback
  );

  const link = async (feedbackIds: readonly Id<"feedback">[]) => {
    try {
      const id = await saveRelease();
      await Promise.all(
        feedbackIds.map((feedbackId) =>
          linkFeedback({ feedbackId, releaseId: id })
        )
      );
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t link the request. Try again.")
      );
    }
  };

  const unlink = async ({ id, title }: WrittenForRequest) => {
    if (!releaseId) {
      return;
    }
    try {
      await unlinkFeedback({ feedbackId: id, releaseId });
      showUndoToast({
        message: `“${title}” is no longer linked.`,
        onUndo: () => linkFeedback({ feedbackId: id, releaseId }),
      });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t unlink the request. Try again.")
      );
    }
  };

  return {
    isLoading: releaseId !== null && requests === undefined,
    link,
    requests: requests ?? [],
    unlink,
  };
}

export type WrittenFor = ReturnType<typeof useWrittenFor>;
