import { useCallback } from "react";
import type { RefletFeedbackProps } from "../types";
import { DEFAULT_WIDGET_LABELS } from "../types";
import { useReportDraft } from "./state/use-report-draft";
import { useReportSubmission } from "./state/use-report-submission";
import { useWidgetConfig } from "./state/use-widget-config";
import { useWidgetSteps } from "./state/use-widget-steps";
import { useWidgetVisibility } from "./state/use-widget-visibility";
import { useCaptureSync } from "./use-capture-sync";

export function useWidgetState(props: RefletFeedbackProps) {
  const config = useWidgetConfig(props);
  const draft = useReportDraft(
    props.labels?.captureFailed ?? DEFAULT_WIDGET_LABELS.captureFailed
  );
  const { gallery, resetDraft, ...report } = draft;
  const { restartSteps, ...steps } = useWidgetSteps(draft);
  const { resetSubmission, ...submission } = useReportSubmission({
    config,
    draft,
    onSubmitted: (feedbackId) => {
      steps.setStep("success");
      props.onSubmit?.({ feedbackId });
      closeAfterSuccess();
    },
    props,
    setStep: steps.setStep,
  });
  const dropReport = useCallback(() => {
    resetSubmission();
    resetDraft();
    restartSteps();
  }, [resetDraft, resetSubmission, restartSteps]);
  const { closeAfterSuccess, ...visibility } = useWidgetVisibility({
    dismissal: config,
    onHide: dropReport,
    onShow: restartSteps,
    props,
    refreshAutomatic: gallery.refreshAutomatic,
  });
  useCaptureSync(
    visibility.isOpen &&
      !submission.isEditingDisabled &&
      steps.step === "compose" &&
      gallery.canRefreshAutomatically &&
      props.captureOnOpen !== false,
    gallery.refreshAutomatic
  );
  return {
    ...report,
    ...gallery,
    ...steps,
    ...submission,
    ...visibility,
    annotations: gallery.activeScreenshot?.annotations ?? [],
    canDismiss: config.dismissForDays !== null,
    canSubmit: report.reportedMessage.length > 0,
    capture: gallery.activeScreenshot?.image ?? null,
    dismissForDays: config.dismissForDays,
    isAnonymous: config.isAnonymous,
    publicKey: config.publicKey,
  };
}

export type WidgetState = ReturnType<typeof useWidgetState>;
