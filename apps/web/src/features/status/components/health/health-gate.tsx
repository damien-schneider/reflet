"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { OrgNotFound } from "@/features/dashboard/components/org-not-found";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import { HealthSkeleton } from "@/features/status/components/health/health-skeleton";
import type { HealthScope } from "@/features/status/lib/health/health-types";

interface HealthGateProps {
  children: (scope: HealthScope) => ReactNode;
  orgSlug: string;
}

/** Finds the workspace first, and says so when there is none. */
export function HealthGate({ children, orgSlug }: HealthGateProps) {
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });
  if (org === undefined) {
    return <HealthSkeleton />;
  }
  if (org === null) {
    return <OrgNotFound />;
  }
  return children({
    isAdmin: isWorkspaceAdmin(org.role),
    isPublic: org.isPublic,
    organizationId: org._id,
    orgSlug,
  });
}
