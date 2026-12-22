"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Suspense, use } from "react";
import { ReleaseEditor } from "@/features/changelog/components/editor/release-editor";
import {
  ReleaseNotFound,
  ReleaseSkeleton,
} from "@/features/changelog/components/editor/release-frame";
import { ReleaseReader } from "@/features/changelog/components/editor/release-reader";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";

interface EditReleaseRouteProps {
  params: Promise<{ orgSlug: string; releaseId: string }>;
}

export default function EditReleaseRoute({ params }: EditReleaseRouteProps) {
  const { orgSlug, releaseId } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });
  const release = useQuery(api.changelog.queries.get, { id: releaseId });

  if (org === null || org?.role === null) {
    return <OrgNotFound />;
  }
  const isElsewhere = org && release && release.organizationId !== org._id;
  if (release === null || isElsewhere) {
    return <ReleaseNotFound orgSlug={orgSlug} />;
  }
  if (org === undefined || release === undefined) {
    return <ReleaseSkeleton orgSlug={orgSlug} />;
  }
  if (org.role === "member") {
    return <ReleaseReader orgSlug={orgSlug} release={release} />;
  }
  return (
    <Suspense fallback={<ReleaseSkeleton orgSlug={orgSlug} />}>
      <ReleaseEditor key={release._id} org={org} release={release} />
    </Suspense>
  );
}
