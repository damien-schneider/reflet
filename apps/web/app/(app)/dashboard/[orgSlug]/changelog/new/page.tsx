"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { usePathname } from "next/navigation";
import { Suspense, use, useState } from "react";
import { DetailPage } from "@/components/page/detail-page";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { ReleaseEditor } from "@/features/changelog/components/editor/release-editor";
import {
  ReleaseBar,
  ReleaseSkeleton,
} from "@/features/changelog/components/editor/release-frame";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";

/**
 * The first save gives the draft its own address without a page load, so this
 * page stays mounted. Coming back to "new" has to start another draft.
 */
function useDraftNumber(newHref: string): number {
  const isNew = usePathname() === newHref;
  const [draft, setDraft] = useState({ hasLeft: false, number: 0 });
  if (!(isNew || draft.hasLeft)) {
    setDraft({ ...draft, hasLeft: true });
  }
  if (isNew && draft.hasLeft) {
    setDraft({ hasLeft: false, number: draft.number + 1 });
  }
  return draft.number;
}

interface NewReleaseRouteProps {
  params: Promise<{ orgSlug: string }>;
}

export default function NewReleaseRoute({ params }: NewReleaseRouteProps) {
  const { orgSlug } = use(params);
  const links = changelogLinks(orgSlug);
  const draftNumber = useDraftNumber(links.new);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === undefined) {
    return <ReleaseSkeleton orgSlug={orgSlug} />;
  }
  if (org === null || org.role === null) {
    return <OrgNotFound />;
  }
  if (org.role === "member") {
    return (
      <DetailPage bar={<ReleaseBar label="New release" orgSlug={orgSlug} />}>
        <ReadOnlyNotice
          className="mt-3"
          membersHref={links.members}
          toDo="write a release"
        />
      </DetailPage>
    );
  }
  return (
    <Suspense fallback={<ReleaseSkeleton orgSlug={orgSlug} />}>
      <ReleaseEditor key={draftNumber} org={org} />
    </Suspense>
  );
}
