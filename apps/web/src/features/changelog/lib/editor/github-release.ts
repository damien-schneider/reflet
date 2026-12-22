import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { isGithubReleaseOutdated } from "@reflet/backend/convex/integrations/github/release_sync_state";

/** Where a release stands on GitHub, from the reader's side. */
export type GithubState =
  | "failed"
  | "imported"
  | "missing"
  | "no_access"
  | "outdated"
  | "pending"
  | "up_to_date";

const PERMISSION_ERROR = "permission_denied";

type GithubFields = Pick<
  Doc<"releases">,
  | "githubPushErrorType"
  | "githubPushStatus"
  | "githubReleaseId"
  | "githubSyncedAt"
  | "syncedFromGithub"
  | "updatedAt"
>;

export function githubStateOf(release: GithubFields): GithubState {
  if (release.syncedFromGithub) {
    return "imported";
  }
  if (release.githubPushStatus === "pending") {
    return "pending";
  }
  if (release.githubPushStatus === "failed") {
    return release.githubPushErrorType === PERMISSION_ERROR
      ? "no_access"
      : "failed";
  }
  if (!release.githubReleaseId) {
    return "missing";
  }
  return isGithubReleaseOutdated(release) ? "outdated" : "up_to_date";
}

interface GithubCopy {
  /** The button, when pushing helps. */
  push?: string;
  text: string;
}

export const GITHUB_COPY: Record<GithubState, GithubCopy> = {
  failed: { push: "Try again", text: "GitHub did not take the release." },
  imported: { text: "Imported from GitHub, so it is edited there." },
  missing: {
    push: "Create the release",
    text: "There is no release on GitHub for this one.",
  },
  no_access: {
    text: "Reflet may not write releases in this repository.",
  },
  outdated: {
    push: "Update it",
    text: "The release on GitHub has an older text.",
  },
  pending: { text: "On its way to GitHub…" },
  up_to_date: { text: "Same text as here." },
};
