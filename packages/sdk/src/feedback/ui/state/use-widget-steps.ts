import { useCallback, useState } from "react";
import type { WidgetStep } from "../../types";
import type { ReportDraft } from "./use-report-draft";

export interface AnnotationTrigger {
  button: HTMLButtonElement;
  thumbnail: HTMLElement;
}

/** Which screen of the widget is shown, and the actions that move between composing, picking and annotating. */
export function useWidgetSteps({
  captureElement,
  gallery,
}: Pick<ReportDraft, "captureElement" | "gallery">) {
  const [step, setStep] = useState<WidgetStep>("compose");
  const [annotationTrigger, setAnnotationTrigger] =
    useState<AnnotationTrigger | null>(null);

  const restartSteps = useCallback(() => {
    setAnnotationTrigger(null);
    setStep("compose");
  }, []);

  const selectElement = useCallback(
    (element: Element, note?: string) => {
      setStep("compose");
      return captureElement(element, note);
    },
    [captureElement]
  );

  return {
    annotateScreenshot: (id: string, trigger: AnnotationTrigger) => {
      setAnnotationTrigger(trigger);
      gallery.selectScreenshot(id);
      setStep("annotate");
    },
    annotationTrigger,
    restartSteps,
    selectElement,
    setStep,
    step,
  };
}
