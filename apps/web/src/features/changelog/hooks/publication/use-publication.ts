"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { Announcement } from "@reflet/backend/convex/changelog/tableFields";
import { useMutation } from "convex/react";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { nearMomentLabel } from "@/lib/moment-label";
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

/** Going online now. */
function usePublishing(
  { hasVersion, saveRelease }: UsePublicationOptions,
  attempt: Attempt
) {
  const publishRelease = useMutation(api.changelog.actions.publish);
  return {
    publish: (announcement: Announcement) =>
      attempt(async () => {
        await publishRelease({ announcement, id: await saveRelease() });
        capture("release_published", { has_version: hasVersion });
      }, "Couldn’t publish the release. Try again."),
  };
}

interface Schedule {
  announcement: Announcement;
  /** The day it had until now. */
  from: number | undefined;
  to: number;
}

/** Going online on a day. Picking one is enough: there is nothing to confirm. */
function useSchedule(
  { hasVersion, releaseId, saveRelease }: UsePublicationOptions,
  attempt: Attempt
) {
  const schedulePublish = useMutation(api.changelog.scheduling.schedulePublish);
  const cancelScheduled = useMutation(
    api.changelog.scheduling.cancelScheduledPublish
  );

  const setDay = async (
    scheduledPublishAt: number,
    announcement: Announcement
  ) =>
    schedulePublish({
      announcement,
      id: await saveRelease(),
      scheduledPublishAt,
    });

  /** Rejects when the server refuses, so a form can say why. */
  const setSchedule = async ({ announcement, from, to }: Schedule) => {
    const id = await setDay(to, announcement);
    if (from === undefined) {
      capture("release_scheduled", { has_version: hasVersion });
    }
    showUndoToast({
      message: `${from === undefined ? "Goes online on" : "Moved to"} ${nearMomentLabel(to)}`,
      onUndo: () =>
        from === undefined
          ? cancelScheduled({ id })
          : setDay(from, announcement),
    });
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
    schedule: (next: Schedule) =>
      attempt(
        () => setSchedule(next),
        "Couldn’t schedule the release. Try again."
      ),
    setSchedule,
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
      }, "Couldn’t take the release back. Try again."),
    unpublish: () =>
      attempt(async () => {
        if (releaseId) {
          await unpublish({ id: releaseId });
          toast.success("The release is offline and a draft again");
        }
      }, "Couldn’t take the release offline. Try again."),
  };
}

export function usePublication(options: UsePublicationOptions) {
  const { attempt, isBusy } = useAttempt();
  const { hasTitle, onTitleMissing } = options;
  const { publish } = usePublishing(options, attempt);
  const { schedule, ...day } = useSchedule(options, attempt);

  /** Nothing goes online without a title. It is asked for before anything else. */
  const whenTitled = <Result>(action: () => Result): Result | undefined => {
    if (hasTitle) {
      return action();
    }
    toast.error("Give the release a title first.");
    onTitleMissing();
  };

  return {
    isBusy,
    publish: (announcement: Announcement) =>
      whenTitled(() => publish(announcement)),
    schedule: (next: Schedule) => whenTitled(() => schedule(next)),
    whenTitled,
    ...day,
    ...useAfterPublish(options, attempt),
  };
}

export type Publication = ReturnType<typeof usePublication>;
