"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { momentInSentence } from "@/features/feedback/request/head/asked-text";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** One line about the last time Reflet read the request. */
export const sortedText = (
  triage: RequestDetail["triage"],
  now: number = Date.now()
): string | null => {
  if (!triage) {
    return null;
  }
  switch (triage.status) {
    case "completed":
      return `Sorted by Reflet ${momentInSentence(triage.at, now)}`;
    case "failed":
      return "Reflet couldn’t sort this one";
    case "running":
      return "Reflet is sorting it";
    default:
      return "Edited since Reflet sorted it";
  }
};

export function useSortAgain({
  _id,
  triage,
}: Pick<RequestDetail, "_id" | "triage">) {
  const start = useMutation(
    api.feedback.auto_tagging_jobs.recomputeFeedbackTriage
  );
  return {
    isSorting: triage?.status === "running",
    sortAgain: async () => {
      try {
        await start({ feedbackId: _id });
        toast.success("Reflet reads it again. Your own choices stay.");
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t sort the request. Try again.")
        );
      }
    },
  };
}
