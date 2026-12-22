import { useContext, useEffect, useRef, useState } from "react";
import { RefletContext } from "../react-context";
import type { FeedbackDialogProps } from "../react-feedback-dialog-types";
import {
  AUTO_CLOSE_DELAY,
  DEFAULT_LABELS,
} from "../react-feedback-dialog-types";
import {
  useBackdropDismiss,
  useModalDialog,
  usePrimaryColor,
  useScrollLock,
} from "./use-dialog-element";
import { useFeedbackDraft } from "./use-feedback-draft";
import type { FeedbackSender } from "./use-feedback-submission";
import { useFeedbackSubmission } from "./use-feedback-submission";
import { useShowBranding } from "./use-show-branding";

const CLOSE_ANIMATION_MS = 200;

/** Props win over what `RefletProvider` holds. */
function useFeedbackSender(props: FeedbackSender): FeedbackSender {
  const context = useContext(RefletContext);
  return {
    baseUrl: props.baseUrl,
    publicKey: props.publicKey ?? context?.publicKey,
    user: props.user ?? context?.user,
    userToken: props.userToken ?? context?.userToken,
  };
}

export type FeedbackDialogState = ReturnType<typeof useFeedbackDialog>;

export function useFeedbackDialog(props: Omit<FeedbackDialogProps, "theme">) {
  const { onClose, onOpen, onOpenChange, onSubmit, open, primaryColor } = props;
  const sender = useFeedbackSender(props);
  const labels = { ...DEFAULT_LABELS, ...props.labels };
  const [isClosing, setIsClosing] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const draft = useFeedbackDraft();
  const submission = useFeedbackSubmission(draft, sender, {
    missingTitleMessage: labels.required,
    onSent: (result) => {
      onSubmit?.(result);
      setTimeout(close, AUTO_CLOSE_DELAY);
    },
  });

  usePrimaryColor(primaryColor, dialogRef);
  useModalDialog(open, dialogRef, titleInputRef);
  useScrollLock(open);
  const showBranding = useShowBranding(open, sender);

  useEffect(() => {
    if (open) {
      onOpen?.();
    }
  }, [open, onOpen]);

  const close = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onOpenChange(false);
      onClose?.();
      draft.clear();
      submission.reset();
    }, CLOSE_ANIMATION_MS);
  };

  useBackdropDismiss(open, dialogRef, close);

  return {
    close,
    dialogRef,
    draft,
    isAnonymous: !(sender.user || sender.userToken),
    isClosing,
    labels,
    showBranding,
    submission,
    titleInputRef,
  };
}
