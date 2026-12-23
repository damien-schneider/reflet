"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useConvexAuth, useQuery } from "convex/react";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import type { Portal } from "@/features/portal/lib/portal-request";
import type { Person } from "@/lib/person";

export type PortalViewer =
  | { kind: "unknown" }
  | { kind: "visitor" }
  | {
      isAdmin: boolean;
      /** Only a confirmed address can be put on a list without another email. */
      isEmailVerified: boolean;
      isTeam: boolean;
      kind: "person";
      person: Person;
    };

/** Who is reading. Unknown until the sign-in is checked, so nothing flashes. */
export function usePortalViewer({ org }: Pick<Portal, "org">): PortalViewer {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const user = useQuery(
    api.auth.queries.getCurrentUser,
    isAuthenticated ? {} : "skip"
  );
  const membership = useQuery(
    api.organizations.members.getMembership,
    isAuthenticated ? { organizationId: org._id } : "skip"
  );
  if (isLoading) {
    return { kind: "unknown" };
  }
  if (!isAuthenticated) {
    return { kind: "visitor" };
  }
  if (!user || membership === undefined) {
    return { kind: "unknown" };
  }
  return {
    isAdmin: isWorkspaceAdmin(membership?.role),
    isEmailVerified: user.emailVerified,
    isTeam: membership !== null,
    kind: "person",
    person: { avatarUrl: user.image, email: user.email, name: user.name },
  };
}
