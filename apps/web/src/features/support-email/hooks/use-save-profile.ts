import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";

/** Saves who answers and when. The page shows the choice before it is stored. */
export function useSaveProfile(organizationId: Id<"organizations">) {
  const update = useMutation(
    api.support.profile.mutations.update
  ).withOptimisticUpdate((store, { shownMemberIds }) => {
    const scope = { organizationId };
    const saved = store.getQuery(
      api.support.profile.queries.getSettings,
      scope
    );
    if (saved && shownMemberIds) {
      store.setQuery(api.support.profile.queries.getSettings, scope, {
        ...saved,
        shownMemberIds,
      });
    }
  });
  return (changes: { hoursText?: string; shownMemberIds?: string[] }) =>
    update({ ...changes, organizationId });
}
