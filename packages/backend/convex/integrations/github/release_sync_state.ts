import type { Doc } from "../../_generated/dataModel";

export function isGithubReleaseOutdated(
  release: Pick<
    Doc<"releases">,
    "githubReleaseId" | "syncedFromGithub" | "githubSyncedAt" | "updatedAt"
  >
): boolean {
  return (
    release.githubReleaseId !== undefined &&
    !release.syncedFromGithub &&
    release.githubSyncedAt !== undefined &&
    release.updatedAt > release.githubSyncedAt
  );
}

/** Every release once: on GitHub only, on Reflet only, or on both. */
export function groupBySync(
  githubReleases: Doc<"githubReleases">[],
  refletReleases: Doc<"releases">[]
) {
  return {
    githubOnly: githubReleases
      .filter((release) => !(release.isDraft || release.refletReleaseId))
      .map((release) => ({
        _id: release._id,
        createdAt: release.createdAt,
        githubReleaseId: release.githubReleaseId,
        htmlUrl: release.htmlUrl,
        name: release.name,
        publishedAt: release.publishedAt,
        tagName: release.tagName,
      })),
    refletOnly: refletReleases
      .filter(
        (release) =>
          release.publishedAt &&
          !release.githubReleaseId &&
          !release.syncedFromGithub
      )
      .map((release) => ({
        _id: release._id,
        githubPushError: release.githubPushError,
        githubPushErrorType: release.githubPushErrorType,
        githubPushStatus: release.githubPushStatus,
        publishedAt: release.publishedAt,
        title: release.title,
        version: release.version,
      })),
    synced: refletReleases
      .filter((release) => release.githubReleaseId)
      .map((release) => ({
        _id: release._id,
        githubHtmlUrl: release.githubHtmlUrl,
        githubReleaseId: release.githubReleaseId,
        publishedAt: release.publishedAt,
        title: release.title,
        version: release.version,
      })),
  };
}

interface PushRequest {
  isManual: boolean;
  /** Chosen for this release, whatever the workspace usually does. */
  isRequested: boolean;
}

/** Whether publishing this release should also write it to GitHub. */
export function shouldPushToGithub(
  release: Pick<
    Doc<"releases">,
    "githubReleaseId" | "githubSyncedAt" | "syncedFromGithub"
  >,
  settings: Doc<"organizations">["changelogSettings"],
  { isManual, isRequested }: PushRequest
): boolean {
  if (release.syncedFromGithub) {
    return false;
  }
  if (isManual) {
    return true;
  }
  const isWrittenOnGithub =
    release.githubReleaseId !== undefined &&
    release.githubSyncedAt === undefined;
  return (
    (isRequested || settings?.pushToGithubOnPublish === true) &&
    !isWrittenOnGithub
  );
}
