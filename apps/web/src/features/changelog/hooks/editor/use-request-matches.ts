"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

interface UseRequestMatchesOptions {
  linkedIds: readonly Id<"feedback">[];
  organizationId: Id<"organizations">;
  releaseId: Id<"releases"> | null;
  saveRelease: () => Promise<Id<"releases">>;
}

/** Requests the text seems to answer. Nothing is linked before a yes. */
export function useRequestMatches({
  linkedIds,
  organizationId,
  releaseId,
  saveRelease,
}: UseRequestMatchesOptions) {
  const matchRequests = useAction(
    api.changelog.ai_actions.matchReleaseFeedback
  );
  const [matchIds, setMatchIds] = useState<readonly Id<"feedback">[]>([]);
  const [isMatching, setIsMatching] = useState(false);
  const available = useQuery(
    api.changelog.feedback_links.getAvailableFeedback,
    matchIds.length > 0
      ? { excludeReleaseId: releaseId ?? undefined, organizationId }
      : "skip"
  );

  const find = (description: string) =>
    withPending(setIsMatching, async () => {
      try {
        const { matches } = await matchRequests({
          description,
          releaseId: await saveRelease(),
        });
        const found = matches
          .map(({ feedbackId }) => feedbackId)
          .filter((id) => !linkedIds.includes(id));
        setMatchIds(found);
        if (found.length === 0) {
          toast.info("No other request matches this text.");
        }
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t look for requests. Try again.")
        );
      }
    });

  return {
    dismiss: (id: Id<"feedback">) =>
      setMatchIds((current) => current.filter((match) => match !== id)),
    find,
    isMatching,
    matches: matchIds
      .filter((id) => !linkedIds.includes(id))
      .map((id) => available?.find((request) => request._id === id))
      .filter((request) => request !== undefined),
  };
}

export type RequestMatches = ReturnType<typeof useRequestMatches>;
