"use client";

import { GithubRelease } from "@/features/changelog/components/publication/after/github-release";
import { OnlineFooter } from "@/features/changelog/components/publication/after/online-footer";
import { ReleaseReport } from "@/features/changelog/components/publication/after/release-report";
import { ReleaseFacts } from "@/features/changelog/components/publication/facts/release-facts";
import { PublicationHead } from "@/features/changelog/components/publication/publication-head";
import { PublishFooter } from "@/features/changelog/components/publication/publish-footer";
import { WhenYouPublish } from "@/features/changelog/components/publication/when-you-publish";
import { WrittenFor } from "@/features/changelog/components/publication/written-for/written-for";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";

/** Everything about a release that is not its text. */
export function PublicationPane({
  editing,
  title,
}: {
  editing: ReleaseEditing;
  title: string;
}) {
  const { org, publication, text } = editing;
  const { release } = text;
  const isOnline = release?.publishedAt !== undefined;

  return (
    <>
      <PublicationHead
        organizationId={org._id}
        release={release}
        title={title}
      />
      <ReleaseFacts editing={editing} />
      {isOnline ? (
        <ReleaseReport onUndo={publication.undoPublish} release={release} />
      ) : null}
      <WrittenFor editing={editing} />
      {isOnline ? (
        <>
          <GithubRelease editing={editing} release={release} />
          <OnlineFooter
            orgSlug={org.slug}
            publication={publication}
            release={release}
          />
        </>
      ) : (
        <>
          <WhenYouPublish editing={editing} />
          <PublishFooter editing={editing} />
        </>
      )}
    </>
  );
}
