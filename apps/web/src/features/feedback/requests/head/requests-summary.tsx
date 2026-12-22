"use client";

import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { ArrowLink } from "@/components/list/arrow-link";
import {
  compareHref,
  reviewHref,
} from "@/features/feedback/workspace/request-links";

export type Summary = FunctionReturnType<typeof api.feedback.requests.summary>;

/** Counting for approval stops here. */
const REVIEW_CAP = 100;

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

/** "37 open requests from 139 people. 3 wait for a first answer." */
export const summaryText = ({
  isPartial,
  open,
  people,
  waiting,
}: Summary): string => {
  if (open === 0) {
    return "No open requests right now.";
  }
  const more = isPartial ? "More than " : "";
  const asked = `${more}${plural(open, "open request", "open requests")} from ${plural(people, "person", "people")}.`;
  if (waiting === 0) {
    return `${asked} Everyone has a first answer.`;
  }
  return `${asked} ${waiting} ${waiting === 1 ? "waits" : "wait"} for a first answer.`;
};

const reviewText = (count: number): string =>
  `${count >= REVIEW_CAP ? "99+" : count} to review`;

const pairsText = (count: number): string =>
  count === 1 ? "1 pair reads alike" : `${count} pairs read alike`;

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
