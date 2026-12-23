import { useCallback, useEffect, useRef, useState } from "react";
import type { Reflet } from "../../../client";
import type { FailureCopy } from "../../core/submission/describe-failure";
import { describeFailure } from "../../core/submission/describe-failure";
import type { SubmitResult, WidgetSubmission } from "../../core/submit";
import {
  attachPreparedScreenshots,
  createFeedbackTransport,
  submitWidgetFeedback,
} from "../../core/submit";

/** A report already saved without all its screenshots only needs those, never a second report. */
function sendReport(
  client: Reflet,
  draft: WidgetSubmission,
  pendingReport: SubmitResult | null
): Promise<SubmitResult> {
  const transport = createFeedbackTransport(client);
  return pendingReport
    ? attachPreparedScreenshots(transport, pendingReport)
    : submitWidgetFeedback(transport, draft);
}

interface SubmissionCopy extends FailureCopy {
  partialUpload: string;
}

export function useFeedbackSubmission(options: {
  client: Reflet | null;
  copy: SubmissionCopy;
  onError: (message: string | null) => void;
  onSubmitted: (feedbackId: string) => void;
}) {
  const [activeRequest, setActiveRequest] = useState<object | null>(null);
  const [pendingReport, setPendingReport] = useState<SubmitResult | null>(null);
  const requestRef = useRef<object | null>(null);
  useEffect(
    () => () => {
      requestRef.current = null;
    },
    []
  );

  const resetSubmission = useCallback(() => {
    requestRef.current = null;
    setPendingReport(null);
    setActiveRequest(null);
  }, []);

  const finishSubmission = (result: SubmitResult) => {
    if (result.pendingScreenshots.length > 0) {
      setPendingReport(result);
      options.onError(options.copy.partialUpload);
      return;
    }
    setPendingReport(null);
    options.onSubmitted(result.feedbackId);
  };

  const submit = async (draft: WidgetSubmission) => {
    if (requestRef.current) {
      return;
    }
    if (!options.client) {
      options.onError(
        "Reflet is missing a publicKey. Pass one to RefletFeedback or RefletProvider."
      );
      return;
    }
    const request = {};
    requestRef.current = request;
    setActiveRequest(request);
    options.onError(null);
    try {
      const result = await sendReport(options.client, draft, pendingReport);
      if (requestRef.current === request) {
        finishSubmission(result);
      }
    } catch (error) {
      if (requestRef.current === request) {
        options.onError(describeFailure(error, options.copy));
      }
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null;
        setActiveRequest(null);
      }
    }
  };

  return {
    hasPendingAttachments: pendingReport !== null,
    isEditingDisabled: activeRequest !== null || pendingReport !== null,
    isSubmitting: activeRequest !== null,
    /** Saved, and waiting for the screenshots that did not get through. */
    pendingReport,
    resetSubmission,
    submit,
  };
}
