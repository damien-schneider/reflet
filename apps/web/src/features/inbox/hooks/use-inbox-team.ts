import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { InboxTeam, TeamMember } from "@/features/inbox/lib/inbox-types";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";

type Members = FunctionReturnType<typeof api.organizations.members.list>;

/** Only admins and owners answer customers, so only they can be assigned. */
const whoCanAnswer = (members: Members | undefined): TeamMember[] =>
  (members ?? [])
    .filter(({ role }) => isWorkspaceAdmin(role))
    .map(({ user, userId }) => ({
      email: user?.email ?? "",
      id: userId,
      image: user?.image ?? undefined,
      name: user?.name ?? undefined,
    }));

type InboxAccess =
  | { state: "loading" | "no-access" | "not-found" }
  | { state: "ready"; team: InboxTeam };

export function useInboxTeam(orgSlug: string): InboxAccess {
  const organization = useQuery(api.organizations.queries.getBySlug, {
    slug: orgSlug,
  });
  const scope = organization ? { organizationId: organization._id } : "skip";
  const membership = useQuery(api.organizations.members.getMembership, scope);
  const members = useQuery(api.organizations.members.list, scope);

  if (organization === null) {
    return { state: "not-found" };
  }
  if (organization === undefined || membership === undefined) {
    return { state: "loading" };
  }
  if (membership?.role !== "admin" && membership?.role !== "owner") {
    return { state: "no-access" };
  }
  return {
    state: "ready",
    team: {
      members: whoCanAnswer(members),
      organization,
      viewerId: membership.userId,
    },
  };
}
