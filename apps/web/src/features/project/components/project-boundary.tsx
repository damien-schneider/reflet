"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { Page } from "@/components/page/page-frame";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import { ProjectContext } from "@/features/project/components/project-context";

/** The bar, the title and the first section, where the page will put them. */
function ProjectLoading() {
  return (
    <div aria-busy="true" className="contents">
      <Page
        bar={
          <div className="flex h-14 items-center ps-5">
            <Skeleton className="h-4 w-36" />
          </div>
        }
        summary={null}
        title={<Skeleton className="h-8 w-44" />}
      >
        <Skeleton className="h-52 w-full" />
      </Page>
    </div>
  );
}

interface ProjectBoundaryProps {
  children: React.ReactNode;
  orgSlug: string;
}

/** Loads the workspace of a settings or developer page and says who is looking. */
export function ProjectBoundary({ children, orgSlug }: ProjectBoundaryProps) {
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });

  if (org === undefined) {
    return <ProjectLoading />;
  }

  if (org === null || org.role === null) {
    return <OrgNotFound />;
  }

  return (
    <ProjectContext
      value={{
        isAdmin: isWorkspaceAdmin(org.role),
        isOwner: org.role === "owner",
        organizationId: org._id,
        orgSlug,
      }}
    >
      {children}
    </ProjectContext>
  );
}
