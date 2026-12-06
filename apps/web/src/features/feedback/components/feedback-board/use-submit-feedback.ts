"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useState } from "react";
import {
  FEEDBACK_AWAITING_PUBLICATION_MESSAGE,
  FEEDBACK_SENT_MESSAGE,
  feedbackSubmissionErrorMessage,
} from "@/features/feedback/lib/feedback-submission-copy";
import { capture } from "@/lib/analytics";

interface NewFeedbackState {
  attachments: string[];
  description: string;
  email: string;
  title: string;
}

const INITIAL_FEEDBACK: NewFeedbackState = {
  attachments: [],
  description: "",
  email: "",
  title: "",
};

interface UseSubmitFeedbackParams {
  assignFeedback: (args: {
    feedbackId: Id<"feedback">;
    assigneeId: string;
  }) => Promise<unknown>;
  closeSubmitDrawer: () => void;
  createFeedbackMember: (args: {
    organizationId: Id<"organizations">;
    title: string;
    description: string;
    attachments?: string[];
    tagId?: Id<"tags">;
  }) => Promise<Id<"feedback">>;
  createFeedbackPublic: (args: {
    organizationId: Id<"organizations">;
    title: string;
    description?: string;
    email?: string;
    attachments?: string[];
  }) => Promise<unknown>;
  isMember: boolean;
  organizationId: Id<"organizations">;
}

export function useSubmitFeedback({
  organizationId,
  isMember,
  createFeedbackPublic,
  createFeedbackMember,
  assignFeedback,
  closeSubmitDrawer,
}: UseSubmitFeedbackParams) {
  const [newFeedback, setNewFeedback] =
    useState<NewFeedbackState>(INITIAL_FEEDBACK);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitTagId, setSubmitTagId] = useState<Id<"tags"> | undefined>();
  const [submitAssigneeId, setSubmitAssigneeId] = useState<
    string | undefined
  >();

  const createFeedback = async (title: string) => {
    const attachments =
      newFeedback.attachments.length > 0 ? newFeedback.attachments : undefined;
    if (!isMember) {
      await createFeedbackPublic({
        attachments,
        description: newFeedback.description.trim() || undefined,
        email: newFeedback.email.trim() || undefined,
        organizationId,
        title,
      });
      return;
    }
    const feedbackId = await createFeedbackMember({
      attachments,
      description: newFeedback.description.trim() || "",
      organizationId,
      tagId: submitTagId,
      title,
    });
    if (submitAssigneeId) {
      await assignFeedback({ assigneeId: submitAssigneeId, feedbackId });
    }
  };

  const handleSubmitFeedback = async () => {
    const trimmedTitle = newFeedback.title.trim();
    if (!trimmedTitle || trimmedTitle.length > MAX_TITLE_LENGTH) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await createFeedback(trimmedTitle);
      capture("feedback_created", {
        source: isMember ? "admin" : "public_board",
      });
      closeSubmitDrawer();
      setNewFeedback(INITIAL_FEEDBACK);
      setSubmitTagId(undefined);
      setSubmitAssigneeId(undefined);
      if (!isMember) {
        toast.success(FEEDBACK_SENT_MESSAGE, {
          description: FEEDBACK_AWAITING_PUBLICATION_MESSAGE,
        });
      }
    } catch (error) {
      setSubmitError(feedbackSubmissionErrorMessage(error));
    }
    setIsSubmitting(false);
  };

  return {
    handleSubmitFeedback,
    isSubmitting,
    newFeedback,
    setNewFeedback,
    setSubmitAssigneeId,
    setSubmitTagId,
    submitAssigneeId,
    submitError,
    submitTagId,
  } as const;
}
