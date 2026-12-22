import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import { personGroups } from "@/features/command-palette/lib/rows/person-rows";
import type { SearchGroup } from "@/features/command-palette/lib/rows/search-row";
import { withRows } from "@/features/command-palette/lib/rows/search-row";

/** What one person asked, voted on and wrote, narrowed by the words typed. */
export const usePersonGroups = (
  personId: Id<"externalUsers"> | undefined,
  org: MemberOrganization | undefined,
  query: string
): { groups: SearchGroup[]; isSearching: boolean } => {
  const profile = useQuery(
    api.people.profile.get,
    personId && org
      ? { organizationId: org._id, person: { externalUserId: personId } }
      : "skip"
  );
  if (!(profile && org)) {
    return {
      groups: [],
      isSearching: personId !== undefined && profile !== null,
    };
  }
  const words = query.trim().toLowerCase();
  const groups = personGroups(profile, org.slug).map((group) => ({
    ...group,
    rows: group.rows.filter(({ snippet = "", title }) =>
      `${title} ${snippet}`.toLowerCase().includes(words)
    ),
  }));
  return { groups: withRows(groups), isSearching: false };
};
