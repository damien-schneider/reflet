"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useAction } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

type RequestMatch = FunctionReturnType<
  typeof api.changelog.ai_actions.matchReleaseFeedback
>["matches"][number];

interface UseRequestMatchesOptions {
  linkedIds: readonly Id<"feedback">[];
  saveRelease: () => Promise<Id<"releases">>;
}

/** Requests the text seems to answer. Nothing is linked before a yes. */
export function useRequestMatches({
  linkedIds,
  saveRelease,
}: UseRequestMatchesOptions) {
  const matchRequests = useAction(
    api.changelog.ai_actions.matchReleaseFeedback
  );
  const linked = new Set(linkedIds);
  const isUnlinked = ({ feedbackId }: RequestMatch) => !linked.has(feedbackId);
  const [matches, setMatches] = useState<readonly RequestMatch[]>([]);
  const [isMatching, setIsMatching] = useState(false);

  const find = (description: string) =>
    withPending(setIsMatching, async () => {
      try {
        const found = await matchRequests({
          description,
          releaseId: await saveRelease(),
        });
        setMatches(found.matches);
        if (!found.matches.some(isUnlinked)) {
          toast.info("No other request matches this text");
        }
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t look for requests. Try again.")
        );
      }
    });

  return {
    dismiss: (id: Id<"feedback">) =>
      setMatches((current) =>
        current.filter(({ feedbackId }) => feedbackId !== id)
      ),
    find,
    isMatching,
    matches: matches.filter(isUnlinked),
  };
}
