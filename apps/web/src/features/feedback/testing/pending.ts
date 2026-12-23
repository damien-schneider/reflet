import type { PendingRequest } from "@/features/feedback/review/review-reason";
import { customer } from "@/features/feedback/testing/people";
import { DAY, NOW } from "@/features/feedback/testing/requests";
import { toId } from "@/lib/convex-helpers";

/** A request that waits for somebody to approve it. */
export const pending = (
  id: string,
  change: Partial<PendingRequest> = {}
): PendingRequest => ({
  _id: toId("feedback", id),
  askedFrom: "portal",
  author: customer(),
  commentCount: 0,
  createdAt: NOW - DAY,
  description: "Reports are blinding at night.",
  excerpt: "Reports are blinding at night.",
  similarTo: null,
  title: "Dark theme for reports",
  triage: null,
  ...change,
});

export const SPAM = pending("spam", {
  aiJunk: 0.97,
  description: "Cheap followers, best price.",
  excerpt: "Cheap followers, best price.",
  title: "BUY FOLLOWERS",
});
