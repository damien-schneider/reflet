"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { use } from "react";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Page } from "@/components/page/page-frame";
import { TopBar } from "@/components/page/top-bar";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import { MilestonesPage } from "@/features/roadmap/components/milestones/milestones-page";

export default function MilestonesRoute({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === undefined) {
    return (
      <Page
        bar={<TopBar crumbs={[{ label: "Milestones" }]} />}
        summary={null}
        title="Milestones"
      >
        <ListSkeleton label="Loading milestones" rows={4} shape="table" />
      </Page>
    );
  }
  if (org === null) {
    return <OrgNotFound />;
  }
  return (
    <MilestonesPage
      isAdmin={isWorkspaceAdmin(org.role)}
      organizationId={org._id}
      orgSlug={orgSlug}
    />
  );
}
