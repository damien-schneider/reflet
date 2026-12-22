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
    pair && { firstId: pair.feedbackA._id, secondId: pair.feedbackB._id }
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

interface Settling {
  comparison: Comparison;
  isDone: boolean;
  /** Only this address waits for its answer. */
  search: string;
}

export interface CompareState extends PagerSteps {
  /** Undefined while it loads, null when there is nothing to compare. */
  comparison: Comparison | null | undefined;
  /** To the pair that waits next, or to the empty page. */
  goOn: () => void;
  onSettling: (step: "done" | "failed" | "started") => void;
  /** Changes with the pair, so a new one starts fresh. */
  pairKey: string;
  /** Null for two that were picked by hand. */
  position: { index: number; total: number } | null;
}

/**
 * The pair in the address, else the first one that waits. A merged pair is gone
 * at once, so it is held on screen until the next one is there.
 */
export function useComparison(workspace: RequestWorkspace): CompareState {
  const router = useRouter();
  const params = useSearchParams();
  const search = params.toString();
  const firstParam = params.get("a");
  const secondParam = params.get("b");
  const isAsked = firstParam !== null && secondParam !== null;
  const pairs = useQuery(api.duplicates.merge.getPendingDuplicates, {
    organizationId: workspace.id,
  });
  const [settling, setSettling] = useState<Settling | null>(null);

  const index =
    pairs && isAsked ? queueIndex(pairs, firstParam, secondParam) : 0;
  const queued = pairs?.[index];
  const isPicked = isAsked && pairs !== undefined && !queued;
  const picked = usePickedComparison(
    isPicked ? firstParam : null,
    isPicked ? secondParam : null
  );
  const waiting = queued ? fromQueue(queued, workspace.isAdmin) : null;
  const found = isPicked ? picked : waiting;
  const current = pairs ? found : undefined;
  const isHeld =
    !current && settling?.search === search && (isAsked || !settling.isDone);
  const comparison = isHeld ? settling?.comparison : current;

  const goTo = (pair: QueuedPair | undefined) =>
    pair ? () => router.replace(hrefOf(workspace.slug, pair)) : undefined;
  const next = queued ? pairs?.[index + 1] : undefined;
  const previous = queued && index > 0 ? pairs?.[index - 1] : undefined;

  return {
    comparison,
    goNext: goTo(next),
    goOn: () => router.replace(hrefOf(workspace.slug, next ?? previous)),
    goPrevious: goTo(previous),
    pairKey: comparison ? keyOf(comparison) : "none",
    onSettling: (step) =>
      setSettling(
        comparison && step !== "failed"
          ? { comparison, isDone: step === "done", search }
          : null
      ),
    position:
      queued && pairs ? { index: index + 1, total: pairs.length } : null,
  };
}
