import type { FormEvent } from "react";
import { useState } from "react";
import { Reflet } from "../client";
import { describeFailure } from "../feedback/core/submission/describe-failure";
import { DEFAULT_WIDGET_LABELS } from "../feedback/types";
import type { FeedbackDialogProps } from "../react-feedback-dialog-types";
import type { CreateFeedbackResponse } from "../types";
import { feedbackDescription } from "./feedback-description";
import type { FeedbackDraft } from "./use-feedback-draft";

export type FeedbackSender = Pick<
  FeedbackDialogProps,
  "baseUrl" | "publicKey" | "user" | "userToken"
>;

const FAILURE_COPY = {
  failed: DEFAULT_WIDGET_LABELS.errorGeneric,
  offline: DEFAULT_WIDGET_LABELS.offline,
};

async function createFeedback(
  draft: FeedbackDraft,
  sender: FeedbackSender & { publicKey: string }
): Promise<CreateFeedbackResponse> {
  const isKnown = Boolean(sender.user || sender.userToken);
  return await new Reflet(sender).create({
    contactEmail: isKnown ? undefined : draft.email.trim() || undefined,
    description: feedbackDescription(draft.description),
    title: draft.title.trim(),
  });
}

export function useFeedbackSubmission(
  draft: FeedbackDraft,
  sender: FeedbackSender,
  options: {
    missingTitleMessage: string;
    onSent: (result: CreateFeedbackResponse) => void;
  }
) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const { publicKey } = sender;
    if (draft.honeypot) {
      setIsSuccess(true);
      return;
    }
    if (!publicKey) {
      setError(
        "Missing publicKey. Provide it as a prop or via RefletProvider."
      );
      return;
    }
    if (!draft.title.trim()) {
      setError(options.missingTitleMessage);
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await createFeedback(draft, { ...sender, publicKey });
      setIsSuccess(true);
      options.onSent(result);
    } catch (err) {
      setError(describeFailure(err, FAILURE_COPY));
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setError(null);
    setIsSuccess(false);
    setIsSubmitting(false);
  };

  return {
    clearError: () => setError(null),
    error,
    isSubmitting,
    isSuccess,
    reset,
    submit,
  };
}
