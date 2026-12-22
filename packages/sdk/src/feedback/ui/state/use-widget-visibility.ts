import { useCallback, useState } from "react";
import type { RefletFeedbackProps } from "../../types";
import { useWidgetDismissal } from "./use-widget-dismissal";

/** Whether the widget is on screen: opening, closing and hiding it for some days. */
export function useWidgetVisibility({
  capturesOnOpen,
  dismissal,
  onHide,
  onShow,
  props,
  refreshAutomatic,
}: {
  capturesOnOpen: boolean;
  dismissal: { dismissalKey: string; dismissForDays: number | null };
  onHide: () => void;
  onShow: () => void;
  props: RefletFeedbackProps;
  refreshAutomatic: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { isDismissed, rememberDismissal } = useWidgetDismissal(dismissal);

  const hide = useCallback(() => {
    setIsOpen(false);
    onHide();
  }, [onHide]);

  const close = useCallback(() => {
    hide();
    props.onClose?.();
  }, [hide, props.onClose]);

  const dismiss = useCallback(() => {
    const until = rememberDismissal();
    if (until === null) {
      return;
    }
    hide();
    props.onDismiss?.({ until });
  }, [hide, props.onDismiss, rememberDismissal]);

  const open = useCallback(() => {
    setIsOpen(true);
    onShow();
    props.onOpen?.();
    if (capturesOnOpen) {
      refreshAutomatic();
    }
  }, [capturesOnOpen, onShow, props.onOpen, refreshAutomatic]);

  return {
    close,
    dismiss,
    isDismissed,
    isOpen,
    open,
  };
}
