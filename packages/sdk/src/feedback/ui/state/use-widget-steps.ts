import { useCallback, useState } from "react";
import type { WidgetStep } from "../../types";
import type { ReportDraft } from "./use-report-draft";

/** Which screen of the widget is shown, and the actions that move between composing, picking and annotating. */
export function useWidgetSteps({
  captureElement,
  gallery,
}: Pick<ReportDraft, "captureElement" | "gallery">) {
  const [step, setStep] = useState<WidgetStep>("compose");
  /** The thumbnail the editor grew out of. It shrinks back into it, and the focus follows. */
  const [annotationTrigger, setAnnotationTrigger] =
    useState<HTMLElement | null>(null);

  const goTo = useCallback(
    (next: WidgetStep) => {
      if (step !== "annotate") {
        setAnnotationTrigger(null);
      }
      setStep(next);
    },
    [step]
  );

  const restartSteps = useCallback(() => {
    setAnnotationTrigger(null);
    setStep("compose");
  }, []);

  const selectElement = useCallback(
    (element: Element, note?: string) => {
      goTo("compose");
      return captureElement(element, note);
    },
    [captureElement, goTo]
  );

  return {
    annotateScreenshot: (id: string, trigger: HTMLElement) => {
      setAnnotationTrigger(trigger);
      gallery.selectScreenshot(id);
      setStep("annotate");
    },
    annotationTrigger,
    restartSteps,
    selectElement,
    setStep: goTo,
    step,
  };
}
