import { collectPageContext } from "../../core/page-context";
import type { RefletFeedbackProps, WidgetStep } from "../../types";
import { DEFAULT_WIDGET_LABELS, SDK_VERSION } from "../../types";
import { useConsoleEvents } from "./use-console-events";
import { useFeedbackSubmission } from "./use-feedback-submission";
import type { ReportDraft } from "./use-report-draft";
import type { WidgetConfig } from "./use-widget-config";

/** Sends the draft, asking an anonymous reporter for an email first. */
export function useReportSubmission({
  config,
  draft,
  onSubmitted,
  props,
  setStep,
}: {
  config: WidgetConfig;
  draft: ReportDraft;
  onSubmitted: (feedbackId: string) => void;
  props: RefletFeedbackProps;
  setStep: (step: WidgetStep) => void;
}) {
  const { email, gallery, honeypot } = draft;
  const { isAnonymous } = config;
  const consoleEvents = useConsoleEvents(props.captureConsole);
  const { submit: send, ...submission } = useFeedbackSubmission({
    client: config.client,
    onError: draft.setError,
    onSubmitted,
    partialUploadMessage:
      props.labels?.attachmentUploadFailed ??
      DEFAULT_WIDGET_LABELS.attachmentUploadFailed,
  });

  const submit = () => {
    if (honeypot) {
      setStep("success");
      return;
    }
    setStep("compose");
    return send({
      context: {
        ...(gallery.activeScreenshot?.context ??
          collectPageContext({ sdkVersion: SDK_VERSION })),
        consoleEvents: consoleEvents(),
        metadata: props.metadata,
        selections: draft.selections,
      },
      email,
      isAnonymous,
      message: draft.reportedMessage,
      screenshots: gallery.screenshots,
    });
  };

  const requestSubmit = () => {
    const needsEmail =
      isAnonymous && email.length === 0 && !submission.hasPendingAttachments;
    if (needsEmail && !honeypot) {
      setStep("email");
      return;
    }
    return submit();
  };

  return { ...submission, requestSubmit, submit };
}
