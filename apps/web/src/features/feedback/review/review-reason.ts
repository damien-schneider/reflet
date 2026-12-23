import type { api } from "@reflet/backend/convex/_generated/api";
import { clarificationValue } from "@reflet/backend/convex/feedback/property_values";
import { WITHHOLD_JUNK_THRESHOLD } from "@reflet/backend/convex/feedback/triage_questions";
import type { FunctionReturnType } from "convex/server";

export type PendingRequest = FunctionReturnType<
  typeof api.feedback.review.listPendingReview
>["items"][number];

/** Under this share of usefulness there is little to work with. */
const LITTLE_TO_GO_ON = 0.25;

export const looksLikeSpam = ({
  aiJunk,
}: Pick<PendingRequest, "aiJunk">): boolean =>
  aiJunk !== undefined && aiJunk >= WITHHOLD_JUNK_THRESHOLD;

type HeldRequest = Pick<PendingRequest, "aiJunk" | "askedFrom" | "triage">;

/** Why nobody outside sees it yet, in one sentence. */
export const reviewReason = (
  { aiJunk, askedFrom, triage }: HeldRequest,
  approvesFirst: boolean
): string => {
  if (aiJunk !== undefined && looksLikeSpam({ aiJunk })) {
    return `It reads like spam or a test. Reflet is ${Math.round(aiJunk * 100)}% sure.`;
  }
  if (triage?.status === "running") {
    return "Reflet is still reading it.";
  }
  return approvesFirst && askedFrom !== "team"
    ? "You approve every request before people see it."
    : "It was held back for you to look at.";
};

/** The queue only says that it is gone, so this names every way out of it. */
export const WHY_IT_LEFT = "It was answered, merged or removed while you read.";

type JudgedRequest = Pick<
  PendingRequest,
  "aiJunk" | "aiNeedsReview" | "aiUsefulness" | "needsClarification"
>;

/** Real, but hard to act on. Not worth saying about spam. */
export const isVague = (request: JudgedRequest): boolean =>
  !looksLikeSpam(request) &&
  (Boolean(clarificationValue(request).value) ||
    (request.aiUsefulness ?? 1) < LITTLE_TO_GO_ON);
