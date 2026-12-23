"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useEffect, useState } from "react";
import { repliesGoingPublic } from "@/features/feedback/actions/replies-going-public";
import type { PendingRequest } from "@/features/feedback/review/review-reason";
import { looksLikeSpam } from "@/features/feedback/review/review-reason";
import type {
  RequestId,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";

interface ApproveAllProps extends Pick<RequestWorkspace, "isPublic"> {
  isApproving: boolean;
  onApprove: (requests: readonly PendingRequest[]) => void;
  waiting: readonly PendingRequest[];
}

/** Long enough that a press on its way to the button lands on nothing. */
export const NEXT_ROUND_MS = 1000;

const NOBODY: ReadonlySet<RequestId> = new Set();

/**
 * Requests that arrive once the button is there wait for its next round, so
 * none goes public that slid in just before the press. When a teammate answers
 * those it had, it leaves for a moment before it is back with the next ones.
 */
function useOffered(
  real: readonly PendingRequest[],
  isApproving: boolean
): readonly PendingRequest[] {
  const [offeredIds, setOfferedIds] = useState(NOBODY);
  const offered = real.filter(({ _id }) => offeredIds.has(_id));
  /** With fewer than two there is no button to press. */
  const isUnseen = isApproving || offeredIds.size < 2;
  if (isUnseen && offered.length < real.length) {
    setOfferedIds(new Set(real.map(({ _id }) => _id)));
  }
  const hasLeft = !isUnseen && offered.length < 2;
  useEffect(() => {
    if (!hasLeft) {
      return;
    }
    const timer = setTimeout(() => setOfferedIds(NOBODY), NEXT_ROUND_MS);
    return () => clearTimeout(timer);
  }, [hasLeft]);
  return offered;
}

/** Everything that reads like a real request, as one answer. */
export function ApproveAll({
  isApproving,
  isPublic,
  onApprove,
  waiting,
}: ApproveAllProps) {
  const real = waiting.filter((request) => !looksLikeSpam(request));
  const offered = useOffered(real, isApproving);
  if (isApproving || offered.length < 2) {
    return null;
  }
  const replies = repliesGoingPublic(offered, { isPublic });
  const others = offered.length === real.length ? "the spam" : "the rest";
  return (
    <>
      {replies ? (
        <Text as="span" size="label" tone="muted">
          {replies}
        </Text>
      ) : null}
      <Button onClick={() => onApprove(offered)} variant="surface">
        {offered.length === waiting.length
          ? `Approve all ${offered.length}`
          : `Approve ${offered.length}, leave ${others}`}
      </Button>
    </>
  );
}
