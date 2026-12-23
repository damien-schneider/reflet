import { useEffect, useRef } from "react";
import type { ConsoleRecorder } from "../../core/console-recorder";
import { startConsoleRecorder } from "../../core/console-recorder";
import type { RefletFeedbackProps } from "../../types";

/** Records the page's console while the widget is mounted. The returned function reads what was recorded so far. */
export function useConsoleEvents(
  captureConsole: RefletFeedbackProps["captureConsole"]
) {
  const recorderRef = useRef<ConsoleRecorder | null>(null);

  useEffect(() => {
    if (captureConsole === false) {
      return;
    }
    const recorder = startConsoleRecorder();
    recorderRef.current = recorder;
    return () => {
      recorderRef.current = null;
      recorder.stop();
    };
  }, [captureConsole]);

  return () => recorderRef.current?.events();
}
