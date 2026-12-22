"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { PortalIdea } from "@reflet/backend/convex/feedback/portal_idea";
import { useConvexAuth, useMutation } from "convex/react";
import { useAtomValue } from "jotai";
import type { ComponentProps } from "react";
import { useState } from "react";
import { LiftVote } from "@/components/request/vote/lift-vote";
import { useSignInFor } from "@/features/portal/hooks/use-sign-in-for";
import { showVote } from "@/features/portal/ideas/vote/show-vote";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { earlyPortalActionAtom } from "@/store/portal";

type VotableIdea = Pick<PortalIdea, "_id" | "title" | "voteCount" | "voteType">;

/** One tap. Without an account, the tap counts right after signing in. */
export function IdeaVote({
  idea,
  ...look
}: { idea: VotableIdea } & Pick<
  ComponentProps<typeof LiftVote>,
  "className" | "direction" | "size"
>) {
  const { isAuthenticated } = useConvexAuth();
  const early = useAtomValue(earlyPortalActionAtom);
  const signInFor = useSignInFor();
  const toggle = useMutation(api.feedback.votes.toggle).withOptimisticUpdate(
    showVote
  );
  const [isPending, setIsPending] = useState(false);
  const isKept = early?.kind === "vote" && early.feedbackId === idea._id;

  const vote = async (isVoted: boolean) => {
    const action = isVoted ? "add" : "remove";
    setIsPending(true);
    try {
      await toggle({ feedbackId: idea._id, voteType: "upvote" });
      capture("feedback_voted", { action });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Your vote didn’t go through. Try it again.")
      );
    }
    setIsPending(false);
  };

  return (
    <LiftVote
      {...look}
      count={idea.voteCount}
      isPending={isPending || isKept}
      isVoted={idea.voteType === "upvote"}
      onSignInNeeded={
        isAuthenticated
          ? undefined
          : () => signInFor({ feedbackId: idea._id, kind: "vote" })
      }
      onVotedChange={vote}
      title={idea.title}
    />
  );
}
