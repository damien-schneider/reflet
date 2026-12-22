import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { replyTimeWords } from "@/features/support/lib/customer-words";
import { wordFor } from "@/lib/count-words";
import { andWords } from "@/lib/list-words";

export type SupportProfile = NonNullable<
  FunctionReturnType<typeof api.support.profile.queries.get>
>;

type OverallStatus = FunctionReturnType<
  typeof api.status.monitors.getAggregateStatus
>["status"];

/** Known trouble saves somebody a message, so it is said before they write. */
const TROUBLE: Partial<Record<OverallStatus, string>> = {
  degraded: "Something isn’t working as it should",
  maintenance: "Maintenance is going on right now",
  major_outage: "Something is down right now",
};

export const troubleWords = (status: OverallStatus): string | undefined =>
  TROUBLE[status];

/** "Maya Chen and Sam Ortiz reply". Only the people who chose to be shown. */
export const whoReplies = (
  { members }: Pick<SupportProfile, "members">,
  workspaceName: string
): string => {
  if (members.length === 0) {
    return `The team of ${workspaceName} replies`;
  }
  const names = andWords(members.map(({ name }) => name));
  return `${names} ${wordFor(members.length, "replies", "reply")}`;
};

/** What we can prove about how fast and when. Empty when we cannot. */
export const replyFacts = (
  profile:
    | Pick<SupportProfile, "hoursText" | "medianFirstReplyMs">
    | null
    | undefined
): string[] =>
  [
    profile?.medianFirstReplyMs === undefined
      ? undefined
      : replyTimeWords(profile.medianFirstReplyMs),
    profile?.hoursText,
  ].filter((fact) => fact !== undefined);
