import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { personGroups } from "@/features/command-palette/lib/rows/person-rows";
import type { FoundGroups } from "@/features/command-palette/lib/rows/search-row";
import { withRows } from "@/features/command-palette/lib/rows/search-row";
import { useSideQuery } from "@/hooks/use-side-query";

/** What one person asked, voted on and wrote, narrowed by the words typed. */
export const usePersonGroups = (
  personId: Id<"externalUsers"> | undefined,
  org: MemberOrganization | undefined,
  query: string
): FoundGroups => {
  const { data: profile, hasFailed } = useSideQuery(
    api.people.profile.get,
    personId && org
      ? { organizationId: org._id, person: { externalUserId: personId } }
      : "skip"
  );
  if (!(profile && org)) {
    return {
      groups: [],
      hasFailed,
      isSearching: personId !== undefined && profile !== null && !hasFailed,
    };
  }
  const words = query.trim().toLowerCase();
  const groups = personGroups(profile, org.slug).map((group) => ({
    ...group,
    rows: group.rows.filter(({ snippet = "", title }) =>
      `${title} ${snippet}`.toLowerCase().includes(words)
    ),
  }));
  return { groups: withRows(groups), hasFailed: false, isSearching: false };
};
