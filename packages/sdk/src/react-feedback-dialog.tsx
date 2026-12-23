import { useEffect, useRef } from "react";
import { CheckIcon, CloseIcon } from "./feedback/ui/icons";
import { DialogPortal } from "./feedback-dialog/dialog-portal";
import { FeedbackForm } from "./feedback-dialog/feedback-form";
import {
  useModalDialog,
  useScrollLock,
} from "./feedback-dialog/use-dialog-element";
import type { FeedbackDialogState } from "./feedback-dialog/use-feedback-dialog";
import { useFeedbackDialog } from "./feedback-dialog/use-feedback-dialog";
import type { FeedbackDialogProps } from "./react-feedback-dialog-types";
import { PoweredByReflet } from "./reflet-mark";

export type {
  FeedbackDialogLabels,
  FeedbackDialogProps,
} from "./react-feedback-dialog-types";

/** Stays until the person closes it: nobody has to read against a clock. */
function SentMessage({ dialog }: { dialog: FeedbackDialogState }) {
  const { labels } = dialog;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  return (
    <div className="sent">
      <span className="sent-mark">
        <CheckIcon size={22} />
      </span>
      <div role="status">
        <h2>{labels.successTitle}</h2>
        <p>{labels.successMessage}</p>
      </div>
      <button
        className="button wide"
        onClick={dialog.close}
        ref={closeRef}
        type="button"
      >
        {labels.close}
      </button>
    </div>
  );
}

function DialogHead({ dialog }: { dialog: FeedbackDialogState }) {
  const { labels } = dialog;
  return (
    <div className="head">
      <h2>{labels.title}</h2>
      <button
        aria-label={labels.close}
        className="icon-button"
        onClick={dialog.close}
        type="button"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

function DialogWindow({ dialog }: { dialog: FeedbackDialogState }) {
  const { close, isClosing, labels, submission } = dialog;
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, close);
  useScrollLock();
  return (
    <dialog
      aria-label={labels.title}
      className="dialog"
      data-closing={isClosing}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      ref={dialogRef}
    >
      {submission.isSuccess ? (
        <SentMessage dialog={dialog} />
      ) : (
        <>
          <DialogHead dialog={dialog} />
          <FeedbackForm dialog={dialog} />
          {dialog.showBranding && <PoweredByReflet />}
        </>
      )}
    </dialog>
  );
}

export function FeedbackDialog(props: FeedbackDialogProps) {
  const dialog = useFeedbackDialog(props);
  if (!props.open) {
    return null;
  }
  return (
    <DialogPortal
      primaryColor={props.primaryColor}
      theme={props.theme ?? "auto"}
    >
      <DialogWindow dialog={dialog} />
    </DialogPortal>
  );
}
