import { useContext, useEffect, useState } from "react";
import { RefletContext } from "../react-context";
import type { FeedbackDialogProps } from "../react-feedback-dialog-types";
import { DEFAULT_LABELS } from "../react-feedback-dialog-types";
import { useFeedbackDraft } from "./use-feedback-draft";
import type { FeedbackSender } from "./use-feedback-submission";
import { useFeedbackSubmission } from "./use-feedback-submission";
import { useShowBranding } from "./use-show-branding";

const CLOSE_ANIMATION_MS = 140;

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

export function useFeedbackDialog(props: FeedbackDialogProps) {
  const { onClose, onOpen, onOpenChange, onSubmit, open } = props;
  const sender = useFeedbackSender(props);
  const labels = { ...DEFAULT_LABELS, ...props.labels };
  const [isClosing, setIsClosing] = useState(false);
  const draft = useFeedbackDraft();
  const submission = useFeedbackSubmission(draft, sender, {
    missingTitleMessage: labels.required,
    onSent: (result) => onSubmit?.(result),
  });
  const showBranding = useShowBranding(open, sender);

  useEffect(() => {
    if (open) {
      onOpen?.();
    }
  }, [open, onOpen]);

  /** What was typed waits for the next time, unless it was sent. */
  const close = () => {
    if (isClosing) {
      return;
    }
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      if (submission.isSuccess) {
        draft.clear();
        submission.reset();
      }
      onOpenChange(false);
      onClose?.();
    }, CLOSE_ANIMATION_MS);
  };

  return {
    close,
    draft,
    isAnonymous: !(sender.user || sender.userToken),
    isClosing,
    labels,
    showBranding,
    submission,
  };
}
