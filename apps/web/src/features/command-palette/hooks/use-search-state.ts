import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useState } from "react";
import { usePersonGroups } from "@/features/command-palette/hooks/use-person-groups";
import { useSearchGroups } from "@/features/command-palette/hooks/use-search-groups";
import type {
  SearchGroup,
  SearchRow,
} from "@/features/command-palette/lib/rows/search-row";
import { allRows } from "@/features/command-palette/lib/rows/search-row";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import type { Person } from "@/lib/person";

interface ChosenPerson {
  id: Id<"externalUsers">;
  person: Person;
  /** What was typed to find them, for the way back. */
  query: string;
}

interface SearchPlace {
  org: MemberOrganization | undefined;
  sections: readonly Section[];
}

interface SearchState {
  active: SearchRow | undefined;
  choosePerson: (chosen: Omit<ChosenPerson, "query">) => void;
  groups: SearchGroup[];
  highlight: (id: string) => void;
  isSearching: boolean;
  leavePerson: () => void;
  person: Person | undefined;
  query: string;
  type: (query: string) => void;
}

/** What is typed, whose things are listed, and which row Enter opens. */
export const useSearchState = (place: SearchPlace): SearchState => {
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<ChosenPerson | null>(null);
  /** Null follows the first row, also when better results arrive above it. */
  const [pickedId, setPickedId] = useState<string | null>(null);
  const everywhere = useSearchGroups(chosen ? "" : query, place);
  const theirs = usePersonGroups(chosen?.id, place.org, query);
  const { groups, isSearching } = chosen ? theirs : everywhere;
  const rows = allRows(groups);
  const [first] = rows;

  const type = (next: string) => {
    setQuery(next);
    setPickedId(null);
  };

  return {
    active: rows.find(({ id }) => id === pickedId) ?? first,
    choosePerson: (person) => {
      setChosen({ ...person, query });
      type("");
    },
    groups,
    highlight: (id) => setPickedId(id === first?.id ? null : id),
    isSearching,
    leavePerson: () => {
      type(chosen?.query ?? "");
      setChosen(null);
    },
    person: chosen?.person,
    query,
    type,
  };
};
