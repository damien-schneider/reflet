import { z } from "zod";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { FeedbackStatusValue } from "../shared/validators";
import { isFeedbackStatusValue } from "../shared/validators";

/** Entries read back at most to find the last stage or claim entry. */
const LOOKBACK = 100;

const statusSchema = z.custom<FeedbackStatusValue>(isFeedbackStatusValue);

/** What `status_changed` and the claim entries of the activity log carry. */
const stageLogDetails = z.object({
  claimedBy: z.string().optional(),
  newStatus: statusSchema.optional(),
  oldStatus: statusSchema.optional(),
  previousOrganizationStatusId: z.string().optional(),
  prNumber: z.number().optional(),
  prUrl: z.string().optional(),
  source: z.string().optional(),
});

export type StageLogDetails = z.infer<typeof stageLogDetails>;

export type ClaimEnd = "expired" | "landed" | "released";

export const claimEndAction = (end: ClaimEnd) => `claim_${end}` as const;

const STAGE_ACTIONS: ReadonlySet<string> = new Set([
  "status_changed",
  claimEndAction("expired"),
  claimEndAction("landed"),
  claimEndAction("released"),
]);

export function readStageLog(log: Doc<"activityLogs">): StageLogDetails {
  try {
    const parsed = stageLogDetails.safeParse(JSON.parse(log.details ?? "{}"));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

/** The last thing that happened to a request's stage or claim. */
export async function latestStageLog(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<{ action: string; details: StageLogDetails } | null> {
  const logs = await ctx.db
    .query("activityLogs")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .order("desc")
    .take(LOOKBACK);
  const latest = logs.find((log) => STAGE_ACTIONS.has(log.action));
  return latest
    ? { action: latest.action, details: readStageLog(latest) }
    : null;
}
