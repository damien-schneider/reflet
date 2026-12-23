"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import type { Grouping } from "@/features/changelog/lib/backfill/backfill-job";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

export interface BackfillOptions {
  grouping: Grouping;
  skipsExisting: boolean;
}

/** Past releases, rebuilt from the git history as drafts. */
export function useBackfill(organizationId: Id<"organizations">) {
  const job = useQuery(api.changelog.retroactive.getRetroactiveJob, {
    organizationId,
  });
  const startJob = useMutation(
    api.changelog.retroactive.startRetroactiveChangelog
  );
  const cancelJob = useMutation(
    api.changelog.retroactive.cancelRetroactiveChangelog
  );
  const dismissJob = useMutation(
    api.changelog.retroactive.dismissRetroactiveJob
  );
  const [isBusy, setIsBusy] = useState(false);

  const run = (action: () => Promise<unknown>, problem: string) =>
    withPending(setIsBusy, async () => {
      try {
        await action();
        return true;
      } catch (error) {
        toast.error(convexErrorMessage(error, problem));
        return false;
      }
    });

  const jobId = job?._id;
  return {
    cancel: async () => {
      if (jobId) {
        await run(
          () => cancelJob({ jobId }),
          "Couldn’t stop the import. Try again."
        );
      }
    },
    dismiss: async () => {
      if (jobId) {
        await run(
          () => dismissJob({ jobId }),
          "Couldn’t hide this message. Try again."
        );
      }
    },
    isBusy,
    job,
    /** True once it runs. */
    start: ({ grouping, skipsExisting }: BackfillOptions) =>
      run(
        () =>
          startJob({
            groupingStrategy: grouping,
            organizationId,
            skipExistingVersions: skipsExisting,
          }),
        "Couldn’t start the import. Try again."
      ),
  };
}
