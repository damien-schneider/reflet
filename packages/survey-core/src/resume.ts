import type { AnswerValue, SurveyQuestion } from "./types";

export interface SavedAnswer {
  questionId: string;
  value: AnswerValue;
}

export interface StartedResponse {
  /** What this person answered on an earlier visit. The session goes on from there. */
  answers?: readonly SavedAnswer[];
  responseId: string;
  /** What they were writing when they left. It waits in its question, not sent yet. */
  unsent?: SavedAnswer;
}

/** Back to where they were writing, or to the question after the last one they answered. */
export const resumeAt = (
  path: readonly Pick<SurveyQuestion, "_id">[],
  { answers = [], unsent }: StartedResponse
): number => {
  const writingAt = path.findIndex(({ _id }) => _id === unsent?.questionId);
  if (writingAt !== -1) {
    return writingAt;
  }
  const saved = new Set(answers.map(({ questionId }) => questionId));
  const next = path.reduce(
    (after, { _id }, index) => (saved.has(_id) ? index + 1 : after),
    0
  );
  return Math.min(next, path.length - 1);
};
