"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { use } from "react";
import { Page } from "@/components/page/page-frame";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import { BoardSkeleton } from "@/features/roadmap/components/board/board-skeleton";
import { RoadmapPage } from "@/features/roadmap/components/page/roadmap-page";

export default function RoadmapRoute({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === undefined) {
    return (
      <Page summary={null} title="Roadmap" width="wide">
        <BoardSkeleton />
      </Page>
    );
  }
  if (org === null) {
    return <OrgNotFound />;
  }
  return (
    <RoadmapPage
      isAdmin={isWorkspaceAdmin(org.role)}
      isMember={org.role !== null}
      organizationId={org._id}
      orgSlug={orgSlug}
    />
  );
}
