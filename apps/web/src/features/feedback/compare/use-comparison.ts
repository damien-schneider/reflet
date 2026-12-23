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

/**
 * The pair in the address, else the first one that waits. It then stays on
 * screen however the queue changes, so nobody merges two they have not read.
 */
function useShownPair(pairs: readonly QueuedPair[] | undefined) {
  const { asked, isInQueue, search } = useAskedPair();
  const [lastShown, setShown] = useState<ShownPair>();
  const shown = lastShown?.search === search ? lastShown : undefined;
  const isAnswering = shown?.isAnswering === true;

  const ids = asked ?? (shown && idsOf(shown.pair));
  const index = pairs && ids ? queueIndex(pairs, ...ids) : 0;
  const queued = pairs?.[index];
  const isOut = pairs !== undefined && !queued;
  const wasQueued = shown !== undefined && isQueued(shown.pair);
  const isTaken = isOut && isInQueue && wasQueued;
  const picked = usePickedComparison(isOut && !isTaken ? asked : undefined);

  const live = queued ?? picked;
  if (live && !(live === shown?.pair && index === shown.index)) {
    setShown({ index, isAnswering, pair: live, search });
  }
  const kept = isAnswering || picked === undefined ? shown?.pair : null;
  return {
    hasLeft: isTaken && !isAnswering,
    /** Where it is among the others, or was before it left. */
    index: isTaken ? shown.index : index,
    isInQueue,
    isWaiting: queued !== undefined,
    others: pairs?.filter((other) => other !== queued) ?? [],
    /** Null when there is nothing to compare, undefined while it loads. */
    pair: live ?? kept,
    /** Whether the address names nobody, so it stays when the queue is empty. */
    isPlain: search === "",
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
