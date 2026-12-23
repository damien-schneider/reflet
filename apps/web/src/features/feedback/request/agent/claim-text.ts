import type { RequestDetail } from "@/features/feedback/workspace/types";
import { clockLabel, momentLabel } from "@/lib/moment-label";

export type Claim = NonNullable<RequestDetail["claim"]>;

/** "Claimed today, 9:52 am. Free again at 11:52 am." */
export const claimText = (
  { claimedAt, expiresAt, pullRequest }: Claim,
  now: number
): string => {
  const claimed = `Claimed ${momentLabel(claimedAt, now).toLowerCase()}.`;
  if (pullRequest) {
    return `${claimed} It opened a pull request.`;
  }
  return expiresAt === null
    ? claimed
    : `${claimed} Free again at ${clockLabel(expiresAt)}.`;
};
