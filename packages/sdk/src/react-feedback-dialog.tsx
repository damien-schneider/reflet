import { FeedbackForm } from "./feedback-dialog/feedback-form";
import { useFeedbackDialog } from "./feedback-dialog/use-feedback-dialog";
import type { FeedbackDialogProps } from "./react-feedback-dialog-types";

export type {
  FeedbackDialogLabels,
  FeedbackDialogProps,
} from "./react-feedback-dialog-types";

function SentMessage({ message, title }: { message: string; title: string }) {
  return (
    <div className="reflet-success">
      <div className="reflet-success-icon">
        <svg
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
          viewBox="0 0 24 24"
        >
          <path d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h2 className="reflet-success-title">{title}</h2>
      <p className="reflet-success-text">{message}</p>
    </div>
  );
}

function DialogHeader({
  closeLabel,
  onClose,
  title,
}: {
  closeLabel: string;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="reflet-header">
      <h2 className="reflet-title">{title}</h2>
      <button
        aria-label={closeLabel}
        className="reflet-close"
        onClick={onClose}
        type="button"
      >
        <svg
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <line x1="18" x2="6" y1="6" y2="18" />
          <line x1="6" x2="18" y1="6" y2="18" />
        </svg>
      </button>
    </div>
  );
}

function RefletBadge() {
  return (
    <div className="reflet-powered">
      Powered by{" "}
      <a href="https://reflet.app" rel="noopener noreferrer" target="_blank">
        Reflet
      </a>
    </div>
  );
}

export function FeedbackDialog({
  theme = "auto",
  ...props
}: FeedbackDialogProps) {
  const dialog = useFeedbackDialog(props);
  const { close, labels } = dialog;

  if (!props.open) {
    return null;
  }

  return (
    <div data-reflet-feedback="" data-theme={theme}>
      <dialog
        aria-label={labels.title}
        className="reflet-dialog"
        data-closing={dialog.isClosing ? "true" : undefined}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        ref={dialog.dialogRef}
      >
        {dialog.submission.isSuccess ? (
          <SentMessage
            message={labels.successMessage}
            title={labels.successTitle}
          />
        ) : (
          <>
            <DialogHeader
              closeLabel={labels.close}
              onClose={close}
              title={labels.title}
            />
            <FeedbackForm dialog={dialog} />
            {dialog.showBranding && <RefletBadge />}
          </>
        )}
      </dialog>
    </div>
  );
}
