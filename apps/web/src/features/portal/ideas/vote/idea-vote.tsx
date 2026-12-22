"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { PortalIdea } from "@reflet/backend/convex/feedback/portal_idea";
import { useConvexAuth, useMutation } from "convex/react";
import { useSetAtom } from "jotai";
import type { ComponentProps } from "react";
import { useState } from "react";
import { LiftVote } from "@/components/request/vote/lift-vote";
import { showVote } from "@/features/portal/ideas/vote/show-vote";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { signInForAtom } from "@/store/portal";

type VotableIdea = Pick<PortalIdea, "_id" | "title" | "voteCount" | "voteType">;

/** One tap. Without an account, the tap counts right after signing in. */
export function IdeaVote({
  idea,
  ...look
}: { idea: VotableIdea } & Pick<
  ComponentProps<typeof LiftVote>,
  "className" | "direction" | "size"
>) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const signInFor = useSetAtom(signInForAtom);
  const toggle = useMutation(api.feedback.votes.toggle).withOptimisticUpdate(
    showVote
  );
  const [isPending, setIsPending] = useState(false);

  const vote = async (isVoted: boolean) => {
    setIsPending(true);
    try {
      await toggle({ feedbackId: idea._id, voteType: "upvote" });
      capture("feedback_voted", { action: isVoted ? "add" : "remove" });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Your vote didn't go through. Try it again.")
      );
    }
    setIsPending(false);
  };

  return (
    <LiftVote
      {...look}
      count={idea.voteCount}
      isPending={isPending || isLoading}
      isVoted={idea.voteType === "upvote"}
      onSignInNeeded={
        isAuthenticated || isLoading
          ? undefined
          : () => signInFor({ feedbackId: idea._id, kind: "vote" })
      }
      onVotedChange={vote}
      title={idea.title}
    />
  );
}
