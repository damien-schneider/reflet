"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { DetailPage } from "@/components/page/detail-page";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { ReleaseArticle } from "@/features/changelog/components/editor/preview/release-article";
import { ReleaseBar } from "@/features/changelog/components/editor/release-frame";
import {
  releaseCrumb,
  storedText,
} from "@/features/changelog/lib/editor/release-text";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";

interface ReleaseReaderProps {
  orgSlug: string;
  release: Doc<"releases">;
}

/** A member who may not edit still reads what is coming. */
export function ReleaseReader({ orgSlug, release }: ReleaseReaderProps) {
  const requests = useQuery(api.changelog.releases.written_for.forRelease, {
    releaseId: release._id,
  });
  return (
    <DetailPage
      bar={
        <ReleaseBar
          label={releaseCrumb(release)}
          orgSlug={orgSlug}
          title={storedText(release).title}
        />
      }
    >
      <ReadOnlyNotice
        className="mt-3 mb-8"
        membersHref={changelogLinks(orgSlug).members}
        toDo="edit this release"
      />
      <ReleaseArticle
        release={release}
        requests={requests ?? []}
        text={storedText(release)}
        version={release.version ?? ""}
      />
    </DetailPage>
  );
}
