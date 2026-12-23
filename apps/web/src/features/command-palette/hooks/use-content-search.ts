import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useState } from "react";
import type { ContentResults } from "@/features/command-palette/lib/rows/content-rows";
import type { ParsedSearch } from "@/features/command-palette/lib/search-scope";
import { parseSearch } from "@/features/command-palette/lib/search-scope";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSideQuery } from "@/hooks/use-side-query";

const SETTLE_MS = 140;
/** The server answers nothing to one letter. */
const MIN_LENGTH = 2;

interface Answer {
  results: ContentResults;
  search: ParsedSearch;
}

interface ContentSearch {
  /** The last answer, also while the next one is on its way. */
  answer: Answer | null;
  hasFailed: boolean;
  isSearching: boolean;
}

/** Keeps what was found on screen while somebody types on: no flicker. */
export const useContentSearch = (
  organizationId: Id<"organizations"> | undefined,
  query: string
): ContentSearch => {
  const settledQuery = useDebouncedValue(query, SETTLE_MS);
  const [held, setHeld] = useState<Answer | null>(null);
  const search = parseSearch(settledQuery);
  const { scope, text } = search;
  const isAsked =
    organizationId !== undefined &&
    scope !== "pages" &&
    text.length >= MIN_LENGTH;
  const { data: results, hasFailed } = useSideQuery(
    api.organizations.content_search.searchWorkspace,
    isAsked
      ? { organizationId, query: text, scope: scope ?? undefined }
      : "skip"
  );
  if (results && results !== held?.results) {
    setHeld({ results, search });
  }
  if (!isAsked) {
    if (held) {
      setHeld(null);
    }
    return {
      answer: null,
      hasFailed: false,
      isSearching: query !== settledQuery,
    };
  }
  const last = hasFailed ? null : held;
  return {
    answer: results ? { results, search } : last,
    hasFailed: hasFailed && !results,
    isSearching: !(results || hasFailed) || query !== settledQuery,
  };
};
