"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** The releases that exist on one side only, and how to bring them over. */
export function useGithubExchange(organizationId: Id<"organizations">) {
  const exchange = useQuery(
    api.integrations.github.queries.getReleaseSyncStatus,
    { organizationId }
  );
  const importRelease = useMutation(
    api.integrations.github.release_mutations.importGithubRelease
  );
  const pushRelease = useMutation(api.changelog.actions.pushToGithub);
  const [busyId, setBusyId] = useState<string | null>(null);

  const attempt = (id: string, task: () => Promise<unknown>, problem: string) =>
    withPending(
      (isPending) => setBusyId(isPending ? id : null),
      async () => {
        try {
          await task();
        } catch (error) {
          toast.error(convexErrorMessage(error, problem));
        }
      }
    );

  return {
    busyId,
    bringIn: (githubReleaseId: Id<"githubReleases">) =>
      attempt(
        githubReleaseId,
        () => importRelease({ githubReleaseId }),
        "Couldn’t bring in the release. Try again."
      ),
    exchange,
    push: (releaseId: Id<"releases">) =>
      attempt(
        releaseId,
        () => pushRelease({ releaseId }),
        "Couldn’t create the release on GitHub. Try again."
      ),
  };
}
