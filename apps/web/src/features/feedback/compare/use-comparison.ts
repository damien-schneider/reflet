"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type {
  Comparison,
  QueuedPair,
} from "@/features/feedback/compare/pair/merge-direction";
import {
  fromQueue,
  queueIndex,
} from "@/features/feedback/compare/pair/merge-direction";
import type { PagerSteps } from "@/features/feedback/workspace/pager";
import { compareHref } from "@/features/feedback/workspace/request-links";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";

const keyOf = ({ first, second }: Comparison): string =>
  [first._id, second._id].join("+");

const hrefOf = (slug: string, pair: QueuedPair | undefined): string =>
  compareHref(
    slug,
    pair && {
      firstId: pair.feedbackA._id,
      isQueued: true,
      secondId: pair.feedbackB._id,
    }
  );

/** Two requests from the address that Reflet did not pair by itself. */
function usePickedComparison(
  firstParam: string | null,
  secondParam: string | null
): Comparison | null | undefined {
  const firstId = useQuery(
    api.feedback.queries.resolveId,
    firstParam ? { id: firstParam } : "skip"
  );
  const secondId = useQuery(
    api.feedback.queries.resolveId,
    secondParam ? { id: secondParam } : "skip"
  );
  const comparison = useQuery(
    api.duplicates.compare.get,
    firstId && secondId ? { firstId, secondId } : "skip"
  );
  return firstId === null || secondId === null ? null : comparison;
}

interface FoundComparison {
  /** Undefined while it loads, null when there is nothing to compare. */
  comparison: Comparison | null | undefined;
  /** The address names two requests. */
  isAsked: boolean;
  /** Going through what Reflet found, instead of two from somewhere else. */
  isInQueue: boolean;
  next?: QueuedPair;
  /** Null for two that were picked by hand. */
  position: { index: number; total: number } | null;
  previous?: QueuedPair;
  search: string;
}

/** The pair in the address, else the first one that waits. */
function useFoundComparison({
  id,
  isAdmin,
}: RequestWorkspace): FoundComparison {
  const params = useSearchParams();
  const firstParam = params.get("a");
  const secondParam = params.get("b");
  const isAsked = firstParam !== null && secondParam !== null;
  const isInQueue = !isAsked || params.has("queue");
  const pairs = useQuery(api.duplicates.merge.getPendingDuplicates, {
    organizationId: id,
  });
  const index =
    pairs && isAsked ? queueIndex(pairs, firstParam, secondParam) : 0;
  const queued = pairs?.[index];
  const isPicked = isAsked && pairs !== undefined && !queued;
  const picked = usePickedComparison(
    isPicked ? firstParam : null,
    isPicked ? secondParam : null
  );
  const search = params.toString();
  if (!(pairs && queued)) {
    const nothing = pairs ? null : undefined;
    const comparison = isPicked ? picked : nothing;
    return { comparison, isAsked, isInQueue, position: null, search };
  }
  return {
    comparison: fromQueue(queued, isAdmin),
    isAsked,
    isInQueue,
    next: pairs[index + 1],
    position: { index: index + 1, total: pairs.length },
    previous: pairs[index - 1],
    search,
  };
}

interface Settling {
  comparison: Comparison;
  isDone: boolean;
  /** Only this address waits for its answer. */
  search: string;
}

/**
 * A merged pair is gone at once, so it is held on screen until the next one is
 * there.
 */
function useHeldComparison({
  comparison: current,
  isAsked,
  search,
}: FoundComparison): Pick<CompareState, "comparison" | "onSettling"> {
  const [settling, setSettling] = useState<Settling | null>(null);
  const isHeld =
    !current && settling?.search === search && (isAsked || !settling.isDone);
  const comparison = isHeld ? settling?.comparison : current;
  return {
    comparison,
    onSettling: (step) =>
      setSettling(
        comparison && step !== "failed"
          ? { comparison, isDone: step === "done", search }
          : null
      ),
  };
}

export interface CompareState
  extends PagerSteps,
    Pick<FoundComparison, "comparison" | "isInQueue" | "position"> {
  /** To the pair that waits next, or to the empty page. */
  goOn: () => void;
  onSettling: (step: "done" | "failed" | "started") => void;
  /** Changes with the pair, so a new one starts fresh. */
  pairKey: string;
}

export function useComparison(workspace: RequestWorkspace): CompareState {
  const router = useRouter();
  const found = useFoundComparison(workspace);
  const { comparison, onSettling } = useHeldComparison(found);
  const { isInQueue, next, position, previous } = found;
  const goTo = (pair: QueuedPair | undefined) =>
    router.replace(hrefOf(workspace.slug, pair));

  return {
    comparison,
    goNext: next && (() => goTo(next)),
    goOn: () => goTo(next ?? previous),
    goPrevious: previous && (() => goTo(previous)),
    isInQueue,
    onSettling,
    pairKey: comparison ? keyOf(comparison) : "none",
    position,
  };
}
