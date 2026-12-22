import { useCallback, useEffect, useRef, useState } from "react";
import type { RefletFeedbackProps } from "../../types";
import { useWidgetDismissal } from "./use-widget-dismissal";

const SUCCESS_CLOSE_DELAY = 2400;

/** Whether the widget is on screen: opening, closing (also shortly after a report is sent) and hiding it for some days. */
export function useWidgetVisibility({
  dismissal,
  onHide,
  onShow,
  props,
  refreshAutomatic,
}: {
  dismissal: { dismissalKey: string; dismissForDays: number | null };
  onHide: () => void;
  onShow: () => void;
  props: RefletFeedbackProps;
  refreshAutomatic: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { isDismissed, rememberDismissal } = useWidgetDismissal(dismissal);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (successTimer.current) {
        clearTimeout(successTimer.current);
      }
    },
    []
  );

  const hide = useCallback(() => {
    if (successTimer.current) {
      clearTimeout(successTimer.current);
    }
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
    if (props.captureOnOpen !== false) {
      refreshAutomatic();
    }
  }, [onShow, props.captureOnOpen, props.onOpen, refreshAutomatic]);

  return {
    close,
    closeAfterSuccess: () => {
      successTimer.current = setTimeout(close, SUCCESS_CLOSE_DELAY);
    },
    dismiss,
    isDismissed,
    isOpen,
    open,
  };
}
