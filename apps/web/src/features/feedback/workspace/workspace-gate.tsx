"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";

interface WorkspaceGateProps {
  children: (workspace: RequestWorkspace) => ReactNode;
  /** Shaped like the page, so nothing moves once the workspace is known. */
  loading: ReactNode;
  slug: string;
}

export function WorkspaceGate({ children, loading, slug }: WorkspaceGateProps) {
  const organization = useQuery(api.organizations.queries.getBySlug, { slug });
  if (organization === undefined) {
    return loading;
  }
  if (organization === null || organization.role === null) {
    return <OrgNotFound />;
  }
  return children({
    approvesFirst: organization.feedbackSettings?.requireApproval ?? false,
    id: organization._id,
    isAdmin: isWorkspaceAdmin(organization.role),
    isPublic: organization.isPublic,
    name: organization.name,
    slug: organization.slug,
  });
}
