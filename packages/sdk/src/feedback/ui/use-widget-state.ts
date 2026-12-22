import { useCallback } from "react";
import { isSelectionAnnotation } from "../core/element-capture";
import type { SubmitResult } from "../core/submit";
import type { RefletFeedbackProps } from "../types";
import type { ReportDraft } from "./state/use-report-draft";
import { useReportDraft } from "./state/use-report-draft";
import { useReportSubmission } from "./state/use-report-submission";
import type { WidgetConfig } from "./state/use-widget-config";
import { useWidgetConfig } from "./state/use-widget-config";
import { useWidgetSteps } from "./state/use-widget-steps";
import { useWidgetVisibility } from "./state/use-widget-visibility";
import { useCaptureSync } from "./use-capture-sync";

/** Something the reporter did and would miss. The screenshot taken on opening is not. */
function holdsWork({ gallery, message }: ReportDraft): boolean {
  return (
    message.trim().length > 0 ||
    gallery.screenshots.some(
      ({ annotations, selection, source }) =>
        source === "manual" ||
        selection !== undefined ||
        annotations.some((annotation) => !isSelectionAnnotation(annotation))
    )
  );
}

/** What the panel reads besides the draft: the settings, who gets the answer, which files still wait. */
function reportFacts(
  { email }: ReportDraft,
  config: WidgetConfig,
  pendingReport: SubmitResult | null
) {
  return {
    canDismiss: config.dismissForDays !== null,
    contactEmail: config.userEmail ?? (email.trim() || null),
    dismissForDays: config.dismissForDays,
    isAnonymous: config.isAnonymous,
    isPendingUpload: (draftId: string) =>
      pendingReport?.pendingScreenshots.some(
        (pending) => pending.draftId === draftId
      ) ?? false,
    publicKey: config.publicKey,
    settings: config.settings,
  };
}

export function useWidgetState(props: RefletFeedbackProps) {
  const config = useWidgetConfig(props);
  const { settings } = config;
  const draft = useReportDraft(settings.labels.captureFailed);
  const { gallery, resetDraft, ...report } = draft;
  const { restartSteps, ...steps } = useWidgetSteps(draft);
  const { pendingReport, resetSubmission, ...submission } = useReportSubmission(
    {
      config,
      draft,
      onSubmitted: (feedbackId) => {
        steps.setStep("success");
        props.onSubmit?.({ feedbackId });
      },
      props,
      setStep: steps.setStep,
    }
  );
  const dropReport = useCallback(() => {
    resetSubmission();
    resetDraft();
    restartSteps();
  }, [resetDraft, resetSubmission, restartSteps]);
  const capturesOnOpen =
    props.captureOnOpen !== false &&
    settings.allowScreenshots &&
    !settings.needsSignIn;
  const visibility = useWidgetVisibility({
    capturesOnOpen,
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
      capturesOnOpen,
    gallery.refreshAutomatic
  );
  return {
    ...report,
    ...gallery,
    ...steps,
    ...submission,
    ...visibility,
    ...reportFacts(draft, config, pendingReport),
    /** The report is saved: whoever waits for it hears so, even without its last screenshots. */
    acceptPartialReport: () => {
      if (pendingReport) {
        props.onSubmit?.({ feedbackId: pendingReport.feedbackId });
      }
    },
    annotations: gallery.activeScreenshot?.annotations ?? [],
    canSubmit: report.reportedMessage.length > 0,
    hasDraft: steps.step !== "success" && holdsWork(draft),
  };
}

export type WidgetState = ReturnType<typeof useWidgetState>;
