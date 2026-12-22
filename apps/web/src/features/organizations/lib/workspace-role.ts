import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";

/** Owners and admins run the workspace. Members take part in it. */
export const isWorkspaceAdmin = (
  role: MemberOrganization["role"] | undefined
): boolean => role === "admin" || role === "owner";
