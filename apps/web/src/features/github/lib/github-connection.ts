import type { api } from "@reflet/backend/convex/_generated/api";
import type { GithubFailure } from "@reflet/backend/convex/integrations/github/github_failure";
import { GITHUB_FAILURE_TEXT } from "@reflet/backend/convex/integrations/github/github_failure";
import type { FunctionReturnType } from "convex/server";
import { momentLabel } from "@/lib/moment-label";

export type GitHubStatus = NonNullable<
  FunctionReturnType<typeof api.integrations.github.queries.getConnectionStatus>
>;

export type IssueSyncState = NonNullable<
  FunctionReturnType<typeof api.integrations.github.issues.getIssueSyncStatus>
>;

export type SyncedRelease = FunctionReturnType<
  typeof api.integrations.github.queries.listGithubReleases
>[number];

export type LabelMapping = FunctionReturnType<
  typeof api.integrations.github.issues.getLabelMappings
>[number];

export type PromoteTrigger = IssueSyncState["promoteTrigger"];

export const PROMOTE_OPTIONS = [
  { label: "Only by hand", value: "manual" },
  { label: "At a stage", value: "on_status" },
  { label: "For every new request", value: "on_create" },
] as const satisfies readonly { label: string; value: PromoteTrigger }[];

interface SyncFacts {
  isSyncing: boolean;
  lastSyncAt?: number;
  lastSyncError?: GithubFailure;
  lastSyncStatus?: GitHubStatus["lastSyncStatus"];
  /** Now, for "Today, 9:41". */
  now: number;
}

/** What to say about the last sync, or null when there was none. */
export function describeSync({
  isSyncing,
  lastSyncAt,
  lastSyncError,
  lastSyncStatus,
  now,
}: SyncFacts): { isFailed: boolean; text: string } | null {
  if (isSyncing || lastSyncStatus === "syncing") {
    return { isFailed: false, text: "Reading from GitHub…" };
  }
  const when = lastSyncAt ? momentLabel(lastSyncAt, now) : null;
  if (lastSyncStatus === "error") {
    return {
      isFailed: true,
      text: `The last sync failed${when ? ` (${when})` : ""}. ${GITHUB_FAILURE_TEXT[lastSyncError ?? "unknown"]}`,
    };
  }
  return when ? { isFailed: false, text: `Last synced: ${when}` } : null;
}
