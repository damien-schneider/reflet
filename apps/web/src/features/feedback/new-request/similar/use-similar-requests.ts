import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { RequestCard } from "@/features/feedback/workspace/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSideQuery } from "@/hooks/use-side-query";

const SEARCH_DELAY_MS = 250;
const MIN_LENGTH = 4;
const MOST_SHOWN = 3;

/** Requests that ask for the same already, while the title of one is typed. */
export function useSimilarRequests(
  organizationId: Id<"organizations">,
  title: string
): readonly RequestCard[] {
  const typed = title.trim();
  const text = useDebouncedValue(typed, SEARCH_DELAY_MS);
  const { data: found } = useSideQuery(
    api.duplicates.compare.search,
    text.length >= MIN_LENGTH ? { organizationId, text } : "skip"
  );
  return typed.length >= MIN_LENGTH ? (found ?? []).slice(0, MOST_SHOWN) : [];
}
