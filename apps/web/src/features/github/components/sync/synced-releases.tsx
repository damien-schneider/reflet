"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { RowCard, RowTitle } from "@/components/list/rows/row-card";
import type { SyncedRelease } from "@/features/github/lib/github-connection";
import { countOf } from "@/lib/count-words";

const VISIBLE_RELEASES = 5;

function releaseMark(release: SyncedRelease): string {
  if (release.isDraft) {
    return "Draft on GitHub";
  }
  if (release.refletReleaseId) {
    return "In your changelog";
  }
  return release.isPrerelease ? "Pre-release" : "Not imported";
}

export function SyncedReleases({
  releases,
}: {
  releases: readonly SyncedRelease[] | undefined;
}) {
  if (!releases) {
    return <ListSkeleton label="Loading releases" shape="table" />;
  }
  if (releases.length === 0) {
    return null;
  }
  const hiddenCount = releases.length - VISIBLE_RELEASES;

  return (
    <div className="flex flex-col gap-3">
      <RowCard label="Releases on GitHub">
        {releases.slice(0, VISIBLE_RELEASES).map((release) => {
          const title = release.name || release.tagName;
          return (
            <li
              className="flex items-center justify-between gap-4 px-4 py-3"
              key={release._id}
            >
              <RowTitle
                sub={title === release.tagName ? null : release.tagName}
                title={title}
              />
              <Text className="shrink-0" size="label" tone="muted">
                {releaseMark(release)}
              </Text>
            </li>
          );
        })}
      </RowCard>
      {hiddenCount > 0 ? (
        <Text as="p" size="label" tone="muted">
          And {countOf(hiddenCount, "older release")}.
        </Text>
      ) : null}
    </div>
  );
}
