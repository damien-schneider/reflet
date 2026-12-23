"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc, Id } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import { useReleaseNotes } from "@/features/changelog/hooks/editor/use-release-notes";
import { useReleaseText } from "@/features/changelog/hooks/editor/use-release-text";
import { useRequestMatches } from "@/features/changelog/hooks/editor/use-request-matches";
import { useWrittenFor } from "@/features/changelog/hooks/editor/use-written-for";
import {
  useAnnouncement,
  useChosenAnnouncement,
} from "@/features/changelog/hooks/publication/use-announcement";
import { usePublication } from "@/features/changelog/hooks/publication/use-publication";
import { useReach } from "@/features/changelog/hooks/publication/use-reach";
import { numberingOf } from "@/features/changelog/lib/editor/versions";

interface UseReleaseEditingOptions {
  initialRelease: Doc<"releases"> | undefined;
  onCreated?: (id: Id<"releases">) => void;
  onTitleMissing: () => void;
  org: MemberOrganization;
}

/** Everything the page and the pane beside it share about one release. */
export function useReleaseEditing({
  initialRelease,
  onCreated,
  onTitleMissing,
  org,
}: UseReleaseEditingOptions) {
  const organizationId = org._id;
  const versions = useQuery(api.changelog.queries.getNextVersion, {
    excludeReleaseId: initialRelease?._id,
    organizationId,
  });
  const numbering = numberingOf(versions, org.changelogSettings?.versionPrefix);
  const chosenHere = useChosenAnnouncement(org);
  const text = useReleaseText({
    announcement: chosenHere.chosen,
    initialRelease,
    onCreated,
    organizationId,
    suggestedVersion: numbering.suggested,
  });
  const { releaseId, saveRelease, version } = text;
  const publication = usePublication({
    hasTitle: text.text.title.trim() !== "",
    hasVersion: version.trim() !== "",
    onTitleMissing,
    releaseId,
    saveRelease,
  });
  const choice = useAnnouncement({ ...chosenHere, org, text });
  const reach = useReach(organizationId, releaseId);
  const writtenFor = useWrittenFor({ releaseId, saveRelease });
  const matches = useRequestMatches({
    linkedIds: writtenFor.requests.map(({ id }) => id),
    saveRelease,
  });
  const notes = useReleaseNotes({
    onApplied: (description) => {
      text.discardEdits();
      matches.find(description);
    },
    organizationId,
    saveRelease,
    version,
  });

  return {
    choice,
    matches,
    notes,
    org,
    publication,
    reach,
    text,
    numbering,
    writtenFor,
  };
}

export type ReleaseEditing = ReturnType<typeof useReleaseEditing>;
