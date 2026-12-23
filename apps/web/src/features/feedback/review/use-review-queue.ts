"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useRef, useState } from "react";
import { useReviewPlace } from "@/features/feedback/review/queue/use-review-place";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import type { ReviewAnswer } from "@/features/feedback/review/use-review-answers";
import { useReviewAnswers } from "@/features/feedback/review/use-review-answers";
import type {
  RequestId,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

/** What stands around a request, also after it left the queue itself. */
const around = (
  waiting: readonly PendingRequest[],
  { _id, createdAt }: PendingRequest
) => {
  const index = waiting.findIndex((request) => request._id === _id);
  if (index !== -1) {
    return { index, next: waiting[index + 1], previous: waiting[index - 1] };
  }
  const older = waiting.findIndex((request) => request.createdAt < createdAt);
  const place = older === -1 ? waiting.length : older;
  return { index, next: waiting[place], previous: waiting[place - 1] };
};

/**
 * The request in the address, else the newest one that waits. It then stays on
 * screen however the queue changes, so A never answers one nobody has read.
 */
function useHeldRequest(
  waiting: readonly PendingRequest[] | undefined,
  answeredIds: ReadonlySet<RequestId>,
  { hold, wantedId }: ReturnType<typeof useReviewPlace>
): PendingRequest | undefined {
  const [shown, setShown] = useState<PendingRequest>();
  const isHeld = shown?._id === wantedId && !answeredIds.has(shown._id);
  const current =
    waiting?.find(({ _id }) => _id === wantedId) ??
    (isHeld ? shown : waiting?.[0]);
  if (current && !(current === shown && current._id === wantedId)) {
    setShown(current);
    hold(current._id);
  }
  return current;
}

export function useReviewQueue({ id, slug }: RequestWorkspace) {
  const place = useReviewPlace(slug);
  const viewportRef = useRef<HTMLDivElement>(null);
  const queue = useQuery(api.feedback.review.listPendingReview, {
    organizationId: id,
  });

  const goTo = (requestId: RequestId | undefined) => {
    place.goTo(requestId);
    viewportRef.current?.scrollTo({ top: 0 });
  };
  const { answer, answeredIds, approveAll, isApproving } = useReviewAnswers({
    onReturn: goTo,
  });

  const waiting = queue?.items.filter(({ _id }) => !answeredIds.has(_id));
  const current = useHeldRequest(waiting, answeredIds, place);
  const { index, next, previous } =
    waiting && current
      ? around(waiting, current)
      : { index: -1, next: undefined, previous: undefined };
  const hasLeft = current !== undefined && index === -1;
  const goOn = () => goTo((next ?? previous)?._id);

  return {
    answerCurrent: (state: ReviewAnswer) => {
      if (current && !hasLeft) {
        goOn();
        answer(current, state);
      }
    },
    approveAll,
    canAnswer: queue?.canApprove ?? false,
    current,
    goNext: next || hasLeft ? goOn : undefined,
    goPrevious: previous && (() => goTo(previous._id)),
    goTo,
    /** The one on screen is not in the queue any more. It stays until they go on. */
    hasLeft,
    index,
    isApproving,
    viewportRef,
    /** Undefined while it loads. */
    waiting,
  };
}
