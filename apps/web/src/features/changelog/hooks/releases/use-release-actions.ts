"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import { releaseName } from "@/features/changelog/lib/releases/release-copy";
import { convexErrorMessage } from "@/lib/convex-error-message";

async function attempt(action: () => Promise<unknown>, problem: string) {
  try {
    await action();
  } catch (error) {
    toast.error(convexErrorMessage(error, problem));
  }
}

/** What an admin can do to a release from the list. */
export function useReleaseActions() {
  const removeRelease = useMutation(api.changelog.actions.remove);
  const unpublishRelease = useMutation(api.changelog.actions.unpublish);
  const undoPublishRelease = useMutation(api.changelog.actions.undoPublish);
  const cancelScheduled = useMutation(
    api.changelog.scheduling.cancelScheduledPublish
  );
  const schedulePublish = useMutation(api.changelog.scheduling.schedulePublish);

  return {
    cancelSchedule: (release: ReleaseRow) =>
      attempt(async () => {
        const { announcement, id, scheduledPublishAt } = release;
        await cancelScheduled({ id });
        const message = `${releaseName(release.title)} is a draft again.`;
        if (scheduledPublishAt === undefined) {
          toast.success(message);
          return;
        }
        showUndoToast({
          message,
          onUndo: () =>
            schedulePublish({ announcement, id, scheduledPublishAt }),
        });
      }, "Couldn’t cancel the schedule. Try again."),
    remove: ({ id }: ReleaseRow) =>
      attempt(
        () => removeRelease({ id }),
        "Couldn’t delete the release. Try again."
      ),
    undoPublish: (id: Id<"releases">) =>
      attempt(async () => {
        await undoPublishRelease({ id });
        toast.success("Taken back. It is a draft again and nobody was told.");
      }, "Couldn’t take the release back. Try again."),
    unpublish: ({ id, title }: ReleaseRow) =>
      attempt(async () => {
        await unpublishRelease({ id });
        toast.success(`${title} is offline. You find it in your drafts.`);
      }, "Couldn’t take the release offline. Try again."),
  };
}

export type ReleaseActions = ReturnType<typeof useReleaseActions>;
