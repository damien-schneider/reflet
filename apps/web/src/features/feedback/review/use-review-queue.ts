"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useSearchParams } from "next/navigation";
import { useRef } from "react";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import type { ReviewAnswer } from "@/features/feedback/review/use-review-answers";
import { useReviewAnswers } from "@/features/feedback/review/use-review-answers";
import type { PagerSteps } from "@/features/feedback/workspace/pager";
import { reviewHref } from "@/features/feedback/workspace/request-links";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";

/** The request in the address, else the newest one that waits. */
export function useReviewQueue({ id, slug }: RequestWorkspace) {
  const askedId = useSearchParams().get("id");
  const viewportRef = useRef<HTMLDivElement>(null);
  const queue = useQuery(api.feedback.review.listPendingReview, {
    organizationId: id,
  });

  const goTo = (requestId: string | undefined) => {
    /** Next follows the history without asking the server for the page. */
    window.history.replaceState(null, "", reviewHref(slug, requestId));
    viewportRef.current?.scrollTo({ top: 0 });
  };
  const { answer, answeredIds, approveAll } = useReviewAnswers({
    onReturn: goTo,
  });

  const waiting = queue?.items.filter(({ _id }) => !answeredIds.has(_id));
  const askedIndex = waiting?.findIndex(({ _id }) => _id === askedId) ?? 0;
  const index = Math.max(0, askedIndex);
  const current = waiting?.[index];
  const next = waiting?.[index + 1];
  const previous = index > 0 ? waiting?.[index - 1] : undefined;
  const step = (request: PendingRequest | undefined) =>
    request ? () => goTo(request._id) : undefined;
  const steps: PagerSteps = { goNext: step(next), goPrevious: step(previous) };

  return {
    ...steps,
    answerCurrent: (state: ReviewAnswer) => {
      if (current) {
        goTo((next ?? previous)?._id);
        answer(current, state);
      }
    },
    approveAll,
    canAnswer: queue?.canApprove ?? false,
    current,
    goTo,
    index,
    viewportRef,
    /** Undefined while it loads. */
    waiting,
  };
}
