import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { formatRelativeAge } from "@/components/list/relative-age-format";

export type InstallStatus = NonNullable<
  FunctionReturnType<typeof api.feedback.install_status.get>
>;

const HOUR_MS = 3_600_000;
const WILDCARD = "*.";

/** "Last seen" is written once an hour, so under an hour is as good as now. */
export function seenLabel(at: number, now: number): string {
  return now - at < HOUR_MS
    ? "in the last hour"
    : formatRelativeAge(at, now).long;
}

/** Where to go and try it: the first allowed site, unless it is a pattern. */
export const siteToOpen = (expectedHost: string | null): string =>
  expectedHost && !expectedHost.startsWith(WILDCARD)
    ? expectedHost
    : "your app";

export function installSummary(status: InstallStatus | undefined): string {
  if (status?.firstReport) {
    return status.firstReport.host
      ? `The feedback widget reports from ${status.firstReport.host}.`
      : "The feedback widget reports from your app.";
  }
  if (status?.lastSeen) {
    return `The feedback widget is on ${status.lastSeen.host}. Send a first report to try the whole way.`;
  }
  const site = status?.expectedHost ?? "your app";
  return `The feedback widget hasn’t reported from ${site} yet. Three steps, the first one usually by a coding agent.`;
}
