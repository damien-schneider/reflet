"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { format } from "date-fns";
import { useState } from "react";
import { capture } from "@/lib/analytics";
import { PublishConfirmDialog } from "./publish-confirm-dialog";

/** Same default as the editor: shipping a release completes its linked feedback. */
const LINKED_FEEDBACK_STATUS = "completed";

interface ListedRelease {
  _id: Id<"releases">;
  feedback?: unknown[];
  notifiedAt?: number;
  title: string;
  version?: string;
}

interface ReleaseListPublishDialogProps {
  onClose: () => void;
  organizationId: Id<"organizations">;
  orgSlug: string;
  release: ListedRelease;
}

/** Publishing from the list gets the same confirmation as the editor. */
export function ReleaseListPublishDialog({
  onClose,
  organizationId,
  orgSlug,
  release,
}: ReleaseListPublishDialogProps) {
  const publishRelease = useMutation(api.changelog.actions.publish);
  const schedulePublish = useMutation(api.changelog.scheduling.schedulePublish);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasVersion = Boolean(release.version);

  const submit = async (task: () => Promise<string>, fallback: string) => {
    setIsSubmitting(true);
    try {
      toast.success(await task());
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : fallback);
    }
    setIsSubmitting(false);
  };

  const publish = () =>
    submit(async () => {
      await publishRelease({
        feedbackStatus: LINKED_FEEDBACK_STATUS,
        id: release._id,
      });
      capture("release_published", { has_version: hasVersion });
      return "Release published";
    }, "Couldn’t publish the release. Try again.");

  const schedule = (scheduledAt: number) =>
    submit(async () => {
      await schedulePublish({
        feedbackStatus: LINKED_FEEDBACK_STATUS,
        id: release._id,
        scheduledPublishAt: scheduledAt,
      });
      capture("release_scheduled", { has_version: hasVersion });
      return `Release scheduled for ${format(scheduledAt, "MMM d, yyyy 'at' h:mm a")}`;
    }, "Couldn’t schedule the release. Try again.");

  return (
    <PublishConfirmDialog
      alreadyAnnounced={release.notifiedAt !== undefined}
      feedbackLinkStatus={LINKED_FEEDBACK_STATUS}
      isSubmitting={isSubmitting}
      linkedFeedbackCount={release.feedback?.length ?? 0}
      onConfirm={publish}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      onSchedule={schedule}
      open
      organizationId={organizationId}
      orgSlug={orgSlug}
      title={release.title}
      version={release.version ?? ""}
    />
  );
}
