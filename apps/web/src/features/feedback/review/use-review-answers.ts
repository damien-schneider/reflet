"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import type { RequestId } from "@/features/feedback/workspace/types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { countOf } from "@/lib/count-words";
import { withPending } from "@/lib/with-pending";

export type ReviewAnswer = "approved" | "internal" | "rejected";

type Asked = Pick<PendingRequest, "_id" | "title">;

const answeredText = (title: string, answer: ReviewAnswer): string =>
  ({
    approved: `Approved “${title}”.`,
    internal: `“${title}” stays with your team.`,
    rejected: `Rejected “${title}”. It is in the trash for 30 days.`,
  })[answer];

const requestsText = (count: number): string => countOf(count, "request");

/** Runs them all, also when one of them fails. */
const settleAll = async (
  requestIds: readonly RequestId[],
  approve: (requestId: RequestId) => Promise<boolean>
) => {
  const ends = await Promise.all(
    requestIds.map(async (requestId) => {
      try {
        return (await approve(requestId)) ? "approved" : "skipped";
      } catch {
        return "failed";
      }
    })
  );
  const endedAs = (end: "approved" | "failed") =>
    requestIds.filter((_, index) => ends[index] === end);
  return { approved: endedAs("approved"), failed: endedAs("failed") };
};

interface ReviewAnswersOptions {
  /** Puts a request on screen again, when somebody asks for that. */
  onReturn: (requestId: RequestId) => void;
}

/** The ones with an answer, also while the server does not know it yet. */
function useAnsweredIds() {
  const [answeredIds, setAnsweredIds] = useState<ReadonlySet<RequestId>>(
    new Set()
  );
  return {
    answeredIds,
    hide: (requestIds: readonly RequestId[]) =>
      setAnsweredIds((ids) => new Set([...ids, ...requestIds])),
    show: (requestIds: readonly RequestId[]) =>
      setAnsweredIds((ids) => {
        const shown = new Set(requestIds);
        return new Set([...ids].filter((id) => !shown.has(id)));
      }),
  };
}

/**
 * Answers take a request off the screen at once. When the server refuses it
 * waits again, and another one may be on screen by then, so that one stays.
 */
export function useReviewAnswers({ onReturn }: ReviewAnswersOptions) {
  const setState = useMutation(api.feedback.publication.setState);
  const approveWaiting = useMutation(api.feedback.publication.approveWaiting);
  const restore = useMutation(api.feedback.actions.restore);
  const { answeredIds, hide, show } = useAnsweredIds();
  const [isApproving, setIsApproving] = useState(false);

  const takeBack = async (requestId: RequestId, answer: ReviewAnswer) => {
    await (answer === "rejected"
      ? restore({ id: requestId })
      : setState({ feedbackId: requestId, state: "pending" }));
    show([requestId]);
  };

  const answer = async ({ _id, title }: Asked, state: ReviewAnswer) => {
    hide([_id]);
    try {
      await setState({ feedbackId: _id, state });
    } catch (error) {
      show([_id]);
      toast.error(
        convexErrorMessage(
          error,
          `Couldn’t save your answer to “${title}”. Try again.`
        ),
        { actionProps: { children: "Show it", onClick: () => onReturn(_id) } }
      );
      return;
    }
    showUndoToast({
      message: answeredText(title, state),
      onUndo: async () => {
        await takeBack(_id, state);
        onReturn(_id);
      },
    });
  };

  const approveAll = async (requests: readonly Asked[]) => {
    const requestIds = requests.map(({ _id }) => _id);
    hide(requestIds);
    const { approved, failed } = await withPending(setIsApproving, () =>
      settleAll(requestIds, (feedbackId) => approveWaiting({ feedbackId }))
    );
    const settled = new Set(approved);
    show(requestIds.filter((id) => !settled.has(id)));
    if (failed.length > 0) {
      toast.error(
        `Couldn’t approve ${failed.length} of ${requestIds.length}. They still wait here.`
      );
    }
    if (approved.length > 0) {
      showUndoToast({
        message: `Approved ${requestsText(approved.length)}`,
        onUndo: () =>
          Promise.all(approved.map((id) => takeBack(id, "approved"))),
      });
    }
  };

  return { answer, answeredIds, approveAll, isApproving };
}
