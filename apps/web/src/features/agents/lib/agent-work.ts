import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { clockLabel } from "@/lib/moment-label";

type AgentWork = FunctionReturnType<typeof api.feedback.agent_work.list>;
export type Claim = AgentWork["claimed"][number];
export type QueuedRequest = AgentWork["next"][number];
export type FinishedWork = AgentWork["recent"][number];

const PRIORITY_LABELS: Record<Claim["priority"], string> = {
  critical: "Critical",
  high: "High",
  low: "Low",
  medium: "Medium",
  none: "No priority",
};

export const priorityLabel = (priority: Claim["priority"]): string =>
  PRIORITY_LABELS[priority];

const MINUTE_MS = 60_000;

/** How far into its two hours a claim is, from 0 to 1. */
export function leaseProgress(
  { claimedAt, expiresAt }: Pick<Claim, "claimedAt" | "expiresAt">,
  now: number
): number {
  if (expiresAt === null) {
    return 1;
  }
  const share = (now - claimedAt) / (expiresAt - claimedAt);
  return Math.min(1, Math.max(0, share));
}

export function leaseLabel(expiresAt: number, now: number): string {
  const minutes = Math.ceil((expiresAt - now) / MINUTE_MS);
  return minutes <= 1
    ? "Free again in a minute if nothing lands"
    : `Free again at ${clockLabel(expiresAt)} if nothing lands`;
}

export function finishedLine({
  agent,
  kind,
  prNumber,
}: Pick<FinishedWork, "agent" | "kind" | "prNumber">): string {
  switch (kind) {
    case "shipped":
      return prNumber
        ? `Shipped by ${agent} with pull request #${prNumber}.`
        : `Shipped by ${agent}.`;
    case "closed":
      return `Closed by ${agent}.`;
    case "expired":
      return `The claim of ${agent} ran out, so it went back in the queue.`;
    default:
      return `The claim of ${agent} was released, so it went back in the queue.`;
  }
}
