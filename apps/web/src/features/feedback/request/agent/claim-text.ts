import { format } from "date-fns";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { momentLabel } from "@/lib/moment-label";

export type Claim = NonNullable<RequestDetail["claim"]>;

/** "Claimed at 9:52. Free again at 11:52." */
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
    : `${claimed} Free again at ${format(expiresAt, "H:mm")}.`;
};
