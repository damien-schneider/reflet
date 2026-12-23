"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Page } from "@/components/page/page-frame";
import { ReleasesPage } from "@/features/changelog/components/releases/releases-page";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";

export function ReleasesRoute({ orgSlug }: { orgSlug: string }) {
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === undefined) {
    return (
      <Page summary={null} title="Releases">
        <ListSkeleton label="Loading releases" shape="table" />
      </Page>
    );
  }
  if (org === null || org.role === null) {
    return <OrgNotFound />;
  }
  return <ReleasesPage isAdmin={isWorkspaceAdmin(org.role)} org={org} />;
}
