import { useRef, useState } from "react";
import type { WidgetState } from "../use-widget-state";

export function useWidgetLauncher(state: WidgetState) {
  const [minimized, setMinimized] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const focusTrigger = () => {
    requestAnimationFrame(() => triggerRef.current?.focus());
  };
  const minimize = () => {
    setMinimized(true);
    focusTrigger();
  };
  const close = () => {
    state.close();
    focusTrigger();
  };
  return {
    close,
    /** Closes the panel without ever costing the reporter what they wrote. */
    leave: state.hasDraft ? minimize : close,
    minimize,
    minimized,
    triggerProps: {
      onClick: () => {
        setMinimized(false);
        if (!state.isOpen) {
          state.open();
        }
      },
      ref: triggerRef,
    },
  };
}

export type WidgetLauncher = ReturnType<typeof useWidgetLauncher>;
