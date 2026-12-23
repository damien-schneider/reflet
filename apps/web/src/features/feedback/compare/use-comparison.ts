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

type AskedIds = readonly [first: string, second: string];
type FoundPair = Comparison | QueuedPair;

const isQueued = (pair: FoundPair): pair is QueuedPair => "feedbackA" in pair;

const idsOf = (pair: FoundPair): AskedIds =>
  isQueued(pair)
    ? [pair.feedbackA._id, pair.feedbackB._id]
    : [pair.first._id, pair.second._id];

/** The same whichever of the two comes first. */
const keyOf = (pair: FoundPair): string => [...idsOf(pair)].sort().join("+");

const hrefOf = (slug: string, pair: QueuedPair | undefined): string =>
  compareHref(
    slug,
    pair && {
      firstId: pair.feedbackA._id,
      isQueued: true,
      secondId: pair.feedbackB._id,
    }
  );

/**
 * Two requests that Reflet did not pair by itself. Null when nobody asked for
 * any, undefined while it is not known yet if somebody did.
 */
function usePickedComparison(
  asked: AskedIds | null | undefined
): Comparison | null | undefined {
  const firstId = useQuery(
    api.feedback.queries.resolveId,
    asked ? { id: asked[0] } : "skip"
  );
  const secondId = useQuery(
    api.feedback.queries.resolveId,
    asked ? { id: asked[1] } : "skip"
  );
  const comparison = useQuery(
    api.duplicates.compare.get,
    firstId && secondId ? { firstId, secondId } : "skip"
  );
  const isNothing = asked === null || firstId === null || secondId === null;
  return isNothing ? null : comparison;
}

interface ShownPair {
  /** Where it is in the queue, or was before it left. */
  index: number;
  /** The one who looks at it answers it, so nobody else took it away. */
  isAnswering: boolean;
  pair: FoundPair;
  /** Only this address shows it. */
  search: string;
}

/** The two requests in the address, if any. */
function useAskedPair() {
  const params = useSearchParams();
  const [firstId, secondId] = [params.get("a"), params.get("b")];
  const asked: AskedIds | null =
    firstId && secondId ? [firstId, secondId] : null;
  return {
    asked,
    /** Going through what Reflet found, instead of two from somewhere else. */
    isInQueue: !asked || params.has("queue"),
    search: params.toString(),
  };
}

/** Where these two are in the queue. Without two, it is the first that waits. */
const placeOf = (pairs: readonly QueuedPair[] | undefined, ids?: AskedIds) => {
  const index = pairs && ids ? queueIndex(pairs, ...ids) : 0;
  const queued = pairs?.[index];
  return {
    index,
    isOut: pairs !== undefined && !queued,
    others: pairs?.filter((other) => other !== queued) ?? [],
    queued,
  };
};

/** What is on screen, for as long as the address stays the same. */
function useHeldPair(search: string) {
  const [last, setShown] = useState<ShownPair>();
  const shown = last?.search === search ? last : undefined;
  const isAnswering = shown?.isAnswering === true;
  const hold = (pair: FoundPair, index: number) => {
    if (pair !== shown?.pair || index !== shown.index) {
      setShown({ index, isAnswering, pair, search });
    }
  };
  return { hold, isAnswering, setShown, shown };
}

/** The pair in the address, else the one on screen, else the first that waits. */
function useLivePair(
  pairs: readonly QueuedPair[] | undefined,
  shown: ShownPair | undefined
) {
  const { asked, isInQueue } = useAskedPair();
  const place = placeOf(pairs, asked ?? (shown && idsOf(shown.pair)));
  const wasQueued = shown !== undefined && isQueued(shown.pair);
  const isTaken = place.isOut && isInQueue && wasQueued;
  const picked = usePickedComparison(
    place.isOut && !isTaken ? asked : undefined
  );
  return {
    ...place,
    /** Where it is among the others, or was before it left. */
    index: isTaken ? shown.index : place.index,
    isInQueue,
    isTaken,
    pair: place.queued ?? picked,
  };
}

/** It stays on screen however the queue changes, so nobody merges two they have not read. */
function useShownPair(pairs: readonly QueuedPair[] | undefined) {
  const { search } = useAskedPair();
  const { hold, isAnswering, setShown, shown } = useHeldPair(search);
  const { isTaken, pair, queued, ...place } = useLivePair(pairs, shown);
  if (pair) {
    hold(pair, place.index);
  }
  const kept = isAnswering || pair === undefined ? shown?.pair : null;
  return {
    ...place,
    hasLeft: isTaken && !isAnswering,
    /** Whether the address names nobody, so it stays when the queue is empty. */
    isPlain: search === "",
    isWaiting: queued !== undefined,
    /** Null when there is nothing to compare, undefined while it loads. */
    pair: pair ?? kept,
    setShown,
  };
}

export interface CompareState extends PagerSteps {
  /** Null when there is nothing to compare, undefined while it loads. */
  comparison: Comparison | null | undefined;
  /** To the pair that waits next, or to the empty page. */
  goOn: () => void;
  /** Somebody else settled it while it was on screen. It stays until they go on. */
  hasLeft: boolean;
  /** Going through what Reflet found, instead of two from somewhere else. */
  isInQueue: boolean;
  onAnswering: (isAnswering: boolean) => void;
  /** How many other pairs wait. */
  otherCount: number;
  /** Changes with the pair, so a new one starts fresh. */
  pairKey: string;
  /** Null for two that are not in the queue. */
  position: { index: number; total: number } | null;
}

export function useComparison(workspace: RequestWorkspace): CompareState {
  const router = useRouter();
  const pairs = useQuery(api.duplicates.merge.getPendingDuplicates, {
    organizationId: workspace.id,
  });
  const found = useShownPair(pairs);
  const { index, isWaiting, others, pair, setShown } = found;
  const [next, previous] = [others[index], others[index - 1]];
  const pairKey = pair ? keyOf(pair) : "none";
  const goTo = (other: QueuedPair | undefined) =>
    router.replace(hrefOf(workspace.slug, other));

  return {
    comparison:
      pair && isQueued(pair) ? fromQueue(pair, workspace.isAdmin) : pair,
    goNext: next && (() => goTo(next)),
    goOn: () => {
      const other = next ?? previous;
      if (!other && found.isPlain) {
        // The empty page has the same address, which would keep this pair.
        setShown(undefined);
      }
      goTo(other);
    },
    goPrevious: previous && (() => goTo(previous)),
    hasLeft: found.hasLeft,
    isInQueue: found.isInQueue,
    onAnswering: (isAnswering) =>
      setShown((shown) =>
        shown && keyOf(shown.pair) === pairKey
          ? { ...shown, isAnswering }
          : shown
      ),
    otherCount: others.length,
    pairKey,
    position: isWaiting ? { index: index + 1, total: others.length + 1 } : null,
  };
}
