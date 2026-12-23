"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import type { FunctionArgs } from "convex/server";
import { VERSION_INCREMENTS } from "@/features/changelog/lib/editor/versions";
import { useProjectContext } from "@/features/project/components/project-context";
import { convexErrorMessage } from "@/lib/convex-error-message";

export type ChangelogSettings = NonNullable<
  FunctionArgs<typeof api.organizations.mutations.update>["changelogSettings"]
>;

type StoredSettings = Omit<ChangelogSettings, "versionIncrement"> & {
  versionIncrement?: string;
};

/** The step is stored as plain text, so only the three known ones count. */
const readSettings = (
  stored: StoredSettings | undefined
): ChangelogSettings => ({
  ...stored,
  versionIncrement: VERSION_INCREMENTS.find(
    (increment) => increment === stored?.versionIncrement
  ),
});

/** What the workspace decided about its releases. Each change saves itself. */
export function useChangelogSettings() {
  const { organizationId, orgSlug } = useProjectContext();
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });
  const update = useMutation(
    api.organizations.mutations.update
  ).withOptimisticUpdate((store, { changelogSettings }) => {
    const query = api.organizations.queries.getBySlug;
    const current = store.getQuery(query, { slug: orgSlug });
    // Only what a member gets carries settings.
    if (current?.role) {
      store.setQuery(
        query,
        { slug: orgSlug },
        {
          ...current,
          changelogSettings: {
            ...current.changelogSettings,
            ...changelogSettings,
          },
        }
      );
    }
  });

  const save = async (changelogSettings: ChangelogSettings) => {
    try {
      await update({ changelogSettings, id: organizationId });
      return true;
    } catch (error) {
      toast.error(convexErrorMessage(error, "Couldn’t save. Try again."));
      return false;
    }
  };

  return {
    save,
    settings: org?.role ? readSettings(org.changelogSettings) : undefined,
  };
}
