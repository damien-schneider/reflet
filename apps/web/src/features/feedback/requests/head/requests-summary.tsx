"use client";

import { ArrowLink } from "@/components/list/arrow-link";
import type { Summary } from "@/features/feedback/requests/head/summary-text";
import {
  compareHref,
  reviewHref,
} from "@/features/feedback/workspace/request-links";
import { countOf } from "@/lib/count-words";

/** Counting for approval stops here. */
const REVIEW_CAP = 100;

const reviewText = (count: number): string =>
  `${count >= REVIEW_CAP ? "99+" : count} to review`;

const pairsText = (count: number): string =>
  countOf(count, "pair reads alike", "pairs read alike");

interface RequestsWaysInProps {
  slug: string;
  summary: Summary | undefined;
}

/** What waits for a decision. Gone when there is nothing to decide. */
export function RequestsWaysIn({ slug, summary }: RequestsWaysInProps) {
  if (!summary || (summary.toReview === 0 && summary.pairs === 0)) {
    return null;
  }
  return (
    <nav aria-label="Waiting for a decision" className="flex flex-wrap gap-x-5">
      {summary.toReview > 0 ? (
        <ArrowLink href={reviewHref(slug)}>
          {reviewText(summary.toReview)}
        </ArrowLink>
      ) : null}
      {summary.pairs > 0 ? (
        <ArrowLink href={compareHref(slug)}>
          {pairsText(summary.pairs)}
        </ArrowLink>
      ) : null}
    </nav>
  );
}
