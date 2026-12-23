import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { QueryCtx } from "../../_generated/server";
import { CLAIM_TTL_MS, claimIsLive, hasOpenPullRequest } from "../agent_queue";
import type { StageLogDetails } from "../stage_log";
import { claimEndAction, readStageLog } from "../stage_log";
import { isFinishedStatus } from "../status_utils";

const MAX_LOGS = 200;

const pullRequest = v.union(
  v.object({ number: v.number(), url: v.string() }),
  v.null()
);

/** The agent working on a request right now. */
export const claimValidator = v.object({
  claimedAt: v.number(),
  claimedBy: v.string(),
  /** Null while its pull request is open, which keeps the claim alive. */
  expiresAt: v.union(v.number(), v.null()),
  pullRequest,
});

const claimEnding = v.union(
  v.literal("expired"),
  v.literal("finished"),
  v.literal("landed"),
  v.literal("released")
);

/** The agent that last worked on it, and how that ended. */
export const lastClaimValidator = v.object({
  agent: v.string(),
  at: v.number(),
  how: claimEnding,
  pullRequest,
});

type Claim = Infer<typeof claimValidator>;
type ClaimEnding = Infer<typeof claimEnding>;
type LastClaim = Infer<typeof lastClaimValidator>;

export function claimOf(feedback: Doc<"feedback">): Claim | null {
  const { claimedAt, claimedBy, linkedPullRequest: linked } = feedback;
  const isLive = claimIsLive(feedback, Date.now());
  if (!isLive || claimedAt === undefined || claimedBy === undefined) {
    return null;
  }
  const isInReview = hasOpenPullRequest(feedback);
  return {
    claimedAt,
    claimedBy,
    expiresAt: isInReview ? null : claimedAt + CLAIM_TTL_MS,
    pullRequest: linked ? { number: linked.number, url: linked.url } : null,
  };
}

const CLAIM_ENDINGS: ReadonlyMap<string, ClaimEnding> = new Map([
  [claimEndAction("expired"), "expired"],
  [claimEndAction("landed"), "landed"],
  [claimEndAction("released"), "released"],
]);

const endingOf = (
  log: Doc<"activityLogs">,
  details: StageLogDetails
): ClaimEnding | undefined => {
  const isFinish =
    log.action === "status_changed" &&
    details.newStatus !== undefined &&
    isFinishedStatus(details.newStatus);
  return isFinish ? "finished" : CLAIM_ENDINGS.get(log.action);
};

function lastClaimIn(
  logs: Doc<"activityLogs">[],
  linked: Doc<"feedback">["linkedPullRequest"]
): LastClaim | null {
  for (const log of logs) {
    const details = readStageLog(log);
    const how = endingOf(log, details);
    if (how && details.claimedBy) {
      return {
        agent: details.claimedBy,
        at: log.createdAt,
        how,
        pullRequest: linked ? { number: linked.number, url: linked.url } : null,
      };
    }
  }
  return null;
}

export interface History {
  lastClaim: LastClaim | null;
  stageSince: number;
}

/** What the log says about the stage and the last agent. */
export async function readHistory(
  ctx: QueryCtx,
  feedback: Doc<"feedback">
): Promise<History> {
  const logs = await ctx.db
    .query("activityLogs")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedback._id))
    .order("desc")
    .take(MAX_LOGS);
  const lastMove = logs.find((log) => log.action === "status_changed");
  return {
    lastClaim: lastClaimIn(logs, feedback.linkedPullRequest),
    stageSince: lastMove?.createdAt ?? feedback.createdAt,
  };
}

const triageRunStatus = v.union(
  v.literal("running"),
  v.literal("completed"),
  v.literal("failed"),
  v.literal("stale")
);

/** What the automatic review last concluded, and why. */
export const triageValidator = v.object({
  at: v.number(),
  /** One sentence, for example "Held pending for publication review; …". */
  reason: v.union(v.string(), v.null()),
  status: triageRunStatus,
  tags: v.array(
    v.object({ name: v.string(), probability: v.number(), tagId: v.id("tags") })
  ),
});

export async function latestTriage(
  ctx: QueryCtx,
  feedbackId: Id<"feedback">
): Promise<Infer<typeof triageValidator> | null> {
  const run = await ctx.db
    .query("feedbackTriageRuns")
    .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
    .order("desc")
    .first();
  if (!run) {
    return null;
  }
  return {
    at: run.completedAt ?? run.startedAt,
    reason: run.publicationDecision ?? null,
    status: run.status,
    tags: (run.suggestions ?? [])
      .filter((suggestion) => suggestion.outcome === "applied")
      .map(({ name, probability, tagId }) => ({ name, probability, tagId })),
  };
}
