"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useConvex, useMutation } from "convex/react";
import { useAtom, useSetAtom } from "jotai";
import { useEffect, useRef } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { PortalAction } from "@/store/portal";
import { commentDraftsAtom, waitingPortalActionAtom } from "@/store/portal";

/** They may have voted or followed long ago, with the account they just used. */
function useRunAction() {
  const convex = useConvex();
  const vote = useMutation(api.feedback.votes.toggle);
  const follow = useMutation(api.feedback.subscriptions.toggle);
  const comment = useMutation(api.feedback.comments.create);
  const setDrafts = useSetAtom(commentDraftsAtom);

  const castVote = async (feedbackId: Id<"feedback">) => {
    const idea = await convex.query(api.feedback.queries.get, {
      id: feedbackId,
    });
    if (idea?.userVoteType === "upvote") {
      toast.info("You already voted for this idea");
      return;
    }
    await vote({ feedbackId, voteType: "upvote" });
    capture("feedback_voted", { action: "add" });
    showUndoToast({
      message: "Your vote is in",
      onUndo: () => vote({ feedbackId, voteType: "upvote" }),
    });
  };

  const startFollowing = async (feedbackId: Id<"feedback">) => {
    const isFollowing = await convex.query(
      api.feedback.subscriptions.isSubscribed,
      { feedbackId }
    );
    if (!isFollowing) {
      await follow({ feedbackId });
    }
    toast.success("You’re following this idea");
  };

  return async (action: PortalAction) => {
    const { feedbackId } = action;
    if (action.kind === "vote") {
      await castVote(feedbackId);
      return;
    }
    if (action.kind === "follow") {
      await startFollowing(feedbackId);
      return;
    }
    await comment({ body: action.body, feedbackId, parentId: action.parentId });
    setDrafts((drafts) => ({ ...drafts, [feedbackId]: "" }));
    toast.success("Your comment is posted");
  };
}

/** Does what a visitor wanted to do before they had to sign in for it. */
export function useFinishAction(isSignedIn: boolean) {
  const [waiting, setWaiting] = useAtom(waitingPortalActionAtom);
  const run = useRunAction();
  const isRunningRef = useRef(false);

  useEffect(() => {
    if (!(isSignedIn && waiting) || isRunningRef.current) {
      return;
    }
    isRunningRef.current = true;
    setWaiting(null);
    run(waiting)
      .catch((error: unknown) => {
        toast.error(
          convexErrorMessage(
            error,
            "You’re signed in, but that last step didn’t go through. Try it again."
          )
        );
      })
      .finally(() => {
        isRunningRef.current = false;
      });
  }, [isSignedIn, run, setWaiting, waiting]);
}
