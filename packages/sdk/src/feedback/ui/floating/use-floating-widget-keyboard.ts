import type { RefObject } from "react";
import { useEffect } from "react";
import { matchesHotkey } from "../keyboard";
import type { WidgetState } from "../use-widget-state";
import { listenToKeydown } from "../widget-events";
import type { WidgetLauncher } from "./use-widget-launcher";

export function useFloatingWidgetKeyboard(options: {
  anchorRef: RefObject<HTMLDivElement | null>;
  hotkey: string | null;
  launcher: WidgetLauncher;
  showPanel: boolean;
  state: WidgetState;
}) {
  const { anchorRef, hotkey, launcher, showPanel, state } = options;
  useEffect(() => {
    if (state.step === "compose") {
      state.annotationTrigger?.focus({ preventScroll: true });
    }
  }, [state.step, state.annotationTrigger]);

  const { leave } = launcher;
  const { setStep, step } = state;
  useEffect(() => {
    if (!showPanel || step === "annotate" || step === "picking") {
      return;
    }
    return listenToKeydown(anchorRef.current, (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }
      if (step === "email") {
        setStep("compose");
      } else {
        leave();
      }
    });
  }, [anchorRef, leave, setStep, showPanel, step]);

  useWidgetHotkey({ anchorRef, hotkey, launcher, showPanel });
}

function useWidgetHotkey({
  anchorRef,
  hotkey,
  launcher,
  showPanel,
}: Omit<Parameters<typeof useFloatingWidgetKeyboard>[0], "state">) {
  const { leave } = launcher;
  const open = launcher.triggerProps.onClick;
  useEffect(() => {
    if (!hotkey) {
      return;
    }
    return listenToKeydown(
      anchorRef.current,
      (event) => {
        if (matchesHotkey(event, hotkey)) {
          event.preventDefault();
          if (showPanel) {
            leave();
          } else {
            open();
          }
        }
      },
      true
    );
  }, [anchorRef, hotkey, leave, open, showPanel]);
}
