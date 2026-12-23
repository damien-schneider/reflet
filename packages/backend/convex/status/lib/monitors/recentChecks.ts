import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../../_generated/dataModel";

export const recentCheckValidator = v.object({
  _id: v.id("statusChecks"),
  checkedAt: v.number(),
  failureReason: v.union(v.string(), v.null()),
  isSlow: v.boolean(),
  isUp: v.boolean(),
  responseTimeMs: v.union(v.number(), v.null()),
  statusCode: v.union(v.number(), v.null()),
  underMaintenance: v.boolean(),
});

/** Why a check failed, in the words the team reads; null when it passed. */
export const failureReasonOf = (
  check: Pick<Doc<"statusChecks">, "errorMessage" | "isUp" | "statusCode">
): string | null => {
  if (check.isUp) {
    return null;
  }
  if (check.errorMessage) {
    return check.errorMessage;
  }
  return check.statusCode === undefined
    ? "No response"
    : `Returned status ${check.statusCode}`;
};

export const toRecentCheck = (
  check: Doc<"statusChecks">
): Infer<typeof recentCheckValidator> => ({
  _id: check._id,
  checkedAt: check.checkedAt,
  failureReason: failureReasonOf(check),
  isSlow: check.isSlow ?? false,
  isUp: check.isUp,
  responseTimeMs: check.responseTimeMs ?? null,
  statusCode: check.statusCode ?? null,
  underMaintenance: check.underMaintenance ?? false,
});
