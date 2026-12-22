"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { Announcement } from "@reflet/backend/convex/changelog/tableFields";
import { useMutation } from "convex/react";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import { timeLabel } from "@/features/changelog/lib/releases/release-copy";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

interface UsePublicationOptions {
  hasTitle: boolean;
  hasVersion: boolean;
  /** Brings the writer to what is missing. */
  onTitleMissing: () => void;
  releaseId: Id<"releases"> | null;
  saveRelease: () => Promise<Id<"releases">>;
}

type Attempt = (
  action: () => Promise<unknown>,
  problem: string
) => Promise<void>;

/** For choices that must not grey out the buttons around them. */
const attemptQuietly: Attempt = async (action, problem) => {
  try {
    await action();
  } catch (error) {
    toast.error(convexErrorMessage(error, problem));
  }
};

function useAttempt() {
  const [isBusy, setIsBusy] = useState(false);
  const attempt: Attempt = (action, problem) =>
    withPending(setIsBusy, () => attemptQuietly(action, problem));
  return { attempt, isBusy };
}

/** Going online, now or on a day. */
function usePublishing(
  { hasTitle, hasVersion, onTitleMissing, saveRelease }: UsePublicationOptions,
  attempt: Attempt
) {
  const publishRelease = useMutation(api.changelog.actions.publish);
  const schedulePublish = useMutation(api.changelog.scheduling.schedulePublish);

  const whenTitled = async (action: () => Promise<void>) => {
    if (hasTitle) {
      await action();
      return;
    }
    toast.error("Give the release a title first.");
    onTitleMissing();
  };

  return {
    publish: (announcement: Announcement) =>
      whenTitled(() =>
        attempt(async () => {
          await publishRelease({ announcement, id: await saveRelease() });
          capture("release_published", { has_version: hasVersion });
        }, "Couldn’t publish the release. Try again.")
      ),
    schedule: (scheduledPublishAt: number, announcement: Announcement) =>
      whenTitled(() =>
        attempt(async () => {
          const id = await saveRelease();
          await schedulePublish({ announcement, id, scheduledPublishAt });
          capture("release_scheduled", { has_version: hasVersion });
        }, "Couldn’t schedule the release. Try again.")
      ),
  };
}

/** Changes to a day that is already set. */
function useSchedule(releaseId: Id<"releases"> | null, attempt: Attempt) {
  const schedulePublish = useMutation(api.changelog.scheduling.schedulePublish);
  const cancelScheduled = useMutation(
    api.changelog.scheduling.cancelScheduledPublish
  );

  const setDay = async (at: number, announcement: Announcement) => {
    if (releaseId) {
      await schedulePublish({
        announcement,
        id: releaseId,
        scheduledPublishAt: at,
      });
    }
  };

  return {
    cancelSchedule: (at: number, announcement: Announcement) =>
      attempt(async () => {
        if (releaseId) {
          await cancelScheduled({ id: releaseId });
          showUndoToast({
            message: "The schedule is off. It is a draft again.",
            onUndo: () => setDay(at, announcement),
          });
        }
      }, "Couldn’t cancel the schedule. Try again."),
    changeAnnouncement: (at: number, announcement: Announcement) =>
      attemptQuietly(
        () => setDay(at, announcement),
        "Couldn’t save that choice. Try again."
      ),
    reschedule: (from: number, to: number, announcement: Announcement) =>
      attempt(async () => {
        await setDay(to, announcement);
        showUndoToast({
          message: `Moved to ${timeLabel(to)}.`,
          onUndo: () => setDay(from, announcement),
        });
      }, "Couldn’t move the release. Try again."),
  };
}

/** What can still be done once it is online. */
function useAfterPublish(options: UsePublicationOptions, attempt: Attempt) {
  const undoPublish = useMutation(api.changelog.actions.undoPublish);
  const unpublish = useMutation(api.changelog.actions.unpublish);
  const pushToGithub = useMutation(api.changelog.actions.pushToGithub);
  const { releaseId, saveRelease } = options;

  return {
    pushToGithub: () =>
      attempt(
        async () => pushToGithub({ releaseId: await saveRelease() }),
        "Couldn’t reach GitHub. Try again."
      ),
    undoPublish: () =>
      attempt(async () => {
        if (releaseId) {
          await undoPublish({ id: releaseId });
          toast.success("Taken back. It is a draft again and nobody was told.");
        }
      }, "Couldn’t take it back. Try again."),
    unpublish: () =>
      attempt(async () => {
        if (releaseId) {
          await unpublish({ id: releaseId });
          toast.success("The release is offline and a draft again.");
        }
      }, "Couldn’t take the release offline. Try again."),
  };
}

export function usePublication(options: UsePublicationOptions) {
  const { attempt, isBusy } = useAttempt();
  return {
    isBusy,
    ...usePublishing(options, attempt),
    ...useSchedule(options.releaseId, attempt),
    ...useAfterPublish(options, attempt),
  };
}

export type Publication = ReturnType<typeof usePublication>;
