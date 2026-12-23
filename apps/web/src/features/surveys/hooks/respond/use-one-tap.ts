import type { AnswerValue } from "@reflet/survey-core";
import { useEffect, useEffectEvent, useState } from "react";
import type { SurveySessionHandle } from "reflet-sdk/surveys";

/** Long enough to see what was chosen, and to correct a slip. */
const PAUSE_MS = 350;

/**
 * Answers and goes on in one tap. The last answer waits for the button: what
 * sends a survey off says so.
 */
export function useOneTap({ next, setAnswer, snapshot }: SurveySessionHandle) {
  const [pick, setPick] = useState<{ value: AnswerValue } | null>(null);
  const goOn = useEffectEvent(() => {
    setPick(null);
    if (!(snapshot.isLastStep || snapshot.isSubmitting)) {
      next();
    }
  });

  useEffect(() => {
    if (!pick) {
      return;
    }
    const timer = setTimeout(() => goOn(), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [pick]);

  return (value: AnswerValue) => {
    setAnswer(value);
    setPick({ value });
  };
}
