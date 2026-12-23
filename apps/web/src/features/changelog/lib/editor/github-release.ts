import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { isGithubFailure } from "@reflet/backend/convex/integrations/github/github_failure";
import {
  isGithubReleaseOutdated,
  isPushRefused,
} from "@reflet/backend/convex/integrations/github/release_sync_state";
import { GITHUB_FAILURE_TEXT } from "@/features/github/lib/github-settings-errors";

/** Where a release stands on GitHub, from the reader's side. */
export type GithubState =
  | "failed"
  | "imported"
  | "missing"
  | "no_access"
  | "outdated"
  | "pending"
  | "up_to_date";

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
    return isPushRefused(release) ? "no_access" : "failed";
  }
  if (!release.githubReleaseId) {
    return "missing";
  }
  return isGithubReleaseOutdated(release) ? "outdated" : "up_to_date";
}

/** Reflet's own reasons are sentences, those of GitHub are codes. */
export const pushProblemText = ({
  githubPushError,
  githubPushErrorType,
}: Pick<Doc<"releases">, "githubPushError" | "githubPushErrorType">): string =>
  isGithubFailure(githubPushErrorType)
    ? GITHUB_FAILURE_TEXT[githubPushErrorType]
    : (githubPushError ?? GITHUB_FAILURE_TEXT.unknown);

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
