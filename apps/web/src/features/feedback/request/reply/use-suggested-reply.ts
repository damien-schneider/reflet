"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useEffect, useState } from "react";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";

const PATIENCE_MS = 45_000;

type SuggestingRequest = Pick<
  RequestDetail,
  "_id" | "aiDraftReply" | "aiDraftReplyGeneratedAt"
>;

/**
 * Asks Reflet for a reply. The server writes it onto the request, so a new date
 * there is how we know that it is done.
 */
export function useSuggestedReply(
  { _id, aiDraftReply, aiDraftReplyGeneratedAt }: SuggestingRequest,
  onReady: (text: string) => void
) {
  const start = useMutation(api.feedback.draft_reply.initiateDraftReply);
  const [before, setBefore] = useState<{ at: number | undefined } | null>(null);
  const isSuggesting = before !== null;

  if (
    before &&
    aiDraftReply &&
    aiDraftReplyGeneratedAt !== undefined &&
    aiDraftReplyGeneratedAt !== before.at
  ) {
    setBefore(null);
    onReady(aiDraftReply);
  }

  useEffect(() => {
    if (!isSuggesting) {
      return;
    }
    const timer = setTimeout(() => {
      setBefore(null);
      toast.error("Reflet couldn’t write a reply. Try again in a moment.");
    }, PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [isSuggesting]);

  const suggest = async () => {
    setBefore({ at: aiDraftReplyGeneratedAt });
    try {
      await start({ feedbackId: _id });
    } catch (error) {
      setBefore(null);
      toast.error(
        convexErrorMessage(error, "Couldn’t ask for a reply. Try again.")
      );
    }
  };
  return { isSuggesting, suggest };
}
