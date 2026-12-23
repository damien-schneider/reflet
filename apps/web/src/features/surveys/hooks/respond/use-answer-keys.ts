import { useEffect, useEffectEvent } from "react";
import type { SurveySessionHandle } from "reflet-sdk/surveys";
import { answerByKey } from "@/features/surveys/lib/respond/answer-keys";
import { isTyping } from "@/lib/typing-target";

const isOnControl = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest("button, a") !== null;

/**
 * Answers from the keyboard: a digit, Y or N chooses, Enter goes on. In a
 * longer text Enter is a new line, so there it takes Ctrl or Cmd as well.
 */
export function useAnswerKeys({
  next,
  setAnswer,
  snapshot,
}: SurveySessionHandle) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const { answers, isSubmitting, phase, question } = snapshot;
    if (phase !== "question" || !question || isSubmitting || event.repeat) {
      return;
    }
    const isCommand = event.metaKey || event.ctrlKey;
    if (event.key === "Enter") {
      const isLongText = event.target instanceof HTMLTextAreaElement;
      if (isCommand || !(isLongText || isOnControl(event.target))) {
        event.preventDefault();
        next();
      }
      return;
    }
    if (isCommand || event.altKey || isTyping(event)) {
      return;
    }
    const answer = answerByKey(event.key, question, answers.get(question._id));
    if (answer !== null) {
      event.preventDefault();
      setAnswer(answer);
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handleKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
