import type { Infer } from "convex/values";
import { v } from "convex/values";
import type { Doc } from "../../_generated/dataModel";
import { changelogTables } from "../../changelog/tableFields";
import { storedRow } from "../../shared/stored_row";
import type { GithubFailure } from "./github_failure";
import { githubTables } from "./tableFields";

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

/** Releases from before the codes of github_failure.ts say "permission_denied". */
const NO_ACCESS: ReadonlySet<string> = new Set([
  "access_lost" satisfies GithubFailure,
  "permission_denied",
]);

/** Reflet may not write in the repository: trying again does not help. */
export const isPushRefused = ({
  githubPushErrorType,
}: Pick<Doc<"releases">, "githubPushErrorType">): boolean =>
  githubPushErrorType !== undefined && NO_ACCESS.has(githubPushErrorType);

const refletRelease = storedRow("releases", changelogTables.releases);

export const releasesBySync = v.object({
  githubOnly: v.array(
    storedRow("githubReleases", githubTables.githubReleases).pick(
      "_id",
      "createdAt",
      "githubReleaseId",
      "htmlUrl",
      "name",
      "publishedAt",
      "tagName"
    )
  ),
  refletOnly: v.array(
    refletRelease.pick(
      "_id",
      "githubPushError",
      "githubPushErrorType",
      "githubPushStatus",
      "publishedAt",
      "title",
      "version"
    )
  ),
  synced: v.array(
    refletRelease.pick(
      "_id",
      "githubHtmlUrl",
      "githubReleaseId",
      "publishedAt",
      "title",
      "version"
    )
  ),
});

/** Every release once: on GitHub only, on Reflet only, or on both. */
export function groupBySync(
  githubReleases: Doc<"githubReleases">[],
  refletReleases: Doc<"releases">[]
): Infer<typeof releasesBySync> {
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
