import type { SurveyEnding } from "@reflet/survey-core";
import { resolveNextStep } from "@reflet/survey-core";
import { endingName, stepName } from "@/features/surveys/lib/flow/map/elements";
import type { QuestionTarget, SurveyQuestion } from "@/store/surveys";

export interface TargetOption {
  group: "Endings" | "Later steps";
  key: string;
  label: string;
  target: QuestionTarget;
}

export interface TargetScope {
  endings: readonly SurveyEnding[];
  questions: readonly SurveyQuestion[];
}

export const targetKey = (target: QuestionTarget): string =>
  target.kind === "question"
    ? `question:${target.questionId}`
    : `ending:${target.endingId}`;

/** Where people can go from here. A survey only moves forward. */
export const targetOptionsFor = (
  question: SurveyQuestion,
  { endings, questions }: TargetScope
): TargetOption[] => [
  ...questions
    .filter((candidate) => candidate.order > question.order)
    .map((candidate): TargetOption => {
      const target = { kind: "question", questionId: candidate._id } as const;
      return {
        group: "Later steps",
        key: targetKey(target),
        label: `${candidate.order + 1}. ${stepName(candidate)}`,
        target,
      };
    }),
  ...endings.map((ending): TargetOption => {
    const target = { endingId: ending.id, kind: "ending" } as const;
    return {
      group: "Endings",
      key: targetKey(target),
      label: endingName(ending),
      target,
    };
  }),
];

/** Where people go when nothing sends them elsewhere. */
export const followingTarget = (
  question: SurveyQuestion,
  { endings, questions }: TargetScope
): QuestionTarget => {
  const step = resolveNextStep(
    { endings: [...endings], questions: [...questions] },
    { ...question, logic: [], next: undefined },
    undefined
  );
  return step.kind === "question"
    ? { kind: "question", questionId: step.question._id }
    : { endingId: step.ending.id, kind: "ending" };
};

/** A new branch should lead somewhere people don't go anyway. */
export const firstDetour = (
  options: readonly TargetOption[],
  following: QuestionTarget
): QuestionTarget | null =>
  options.find(({ key }) => key !== targetKey(following))?.target ??
  options[0]?.target ??
  null;
