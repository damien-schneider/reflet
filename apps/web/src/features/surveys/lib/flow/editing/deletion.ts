import type { QuestionDraft } from "@reflet/backend/convex/surveys/lib/ai_draft_schema";
import type { SurveyEnding } from "@reflet/survey-core";
import type { InsertAnchor } from "@/features/surveys/hooks/editor/steps/use-step-actions";
import { endingName, stepName } from "@/features/surveys/lib/flow/map/elements";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type {
  QuestionId,
  QuestionTarget,
  SurveyQuestion,
} from "@/store/surveys";

export type Deletion = {
  name: string;
  /** What goes with it and can't come back. None: it can be undone. */
  warning: string | null;
} & (
  | {
      kind: "question";
      questionId: QuestionId;
      restore: { anchor: InsertAnchor; draft: QuestionDraft };
    }
  | { endings: SurveyEnding[]; kind: "ending"; previous: SurveyEnding[] }
);

const countOf = (count: number, one: string, many: string): string =>
  `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

const pathsTo = (
  model: FlowModel,
  isTarget: (target: QuestionTarget) => boolean
): number =>
  model.questions
    .flatMap((question) => [
      ...(question.logic ?? []).map((rule) => rule.target),
      ...(question.next ? [question.next] : []),
    ])
    .filter(isTarget).length;

const removedPaths = (count: number): string | null =>
  count > 0
    ? `${countOf(count, "path that leads here is", "paths that lead here are")} removed.`
    : null;

const draftOf = (question: SurveyQuestion): QuestionDraft => ({
  config: question.config,
  description: question.description,
  required: question.required,
  title: question.title,
  type: question.type,
});

export const questionDeletion = (
  model: FlowModel,
  questionId: QuestionId
): Deletion | null => {
  const index = model.questions.findIndex((q) => q._id === questionId);
  const question = model.questions[index];
  if (!question) {
    return null;
  }
  const answers = model.stats?.byQuestion.get(questionId)?.answered ?? 0;
  const outgoing =
    (question.logic?.length ?? 0) + (question.next === undefined ? 0 : 1);
  const incoming = pathsTo(
    model,
    (target) => target.kind === "question" && target.questionId === questionId
  );
  const lost = [
    answers > 0
      ? `${countOf(answers, "answer is", "answers are")} deleted with it.`
      : null,
    outgoing > 0
      ? `${countOf(outgoing, "path that starts here goes", "paths that start here go")} too.`
      : null,
    removedPaths(incoming),
  ].filter((line) => line !== null);
  return {
    kind: "question",
    name: stepName(question),
    questionId,
    restore: {
      anchor: { after: model.questions[index - 1]?._id ?? null },
      draft: draftOf(question),
    },
    warning: lost.length > 0 ? `${lost.join(" ")} This can’t be undone.` : null,
  };
};

/** A survey needs one ending, so the last one stays. */
export const endingDeletion = (
  model: FlowModel,
  endingId: string
): Deletion | null => {
  const ending = model.endings.find(({ id }) => id === endingId);
  if (!ending || model.endings.length === 1) {
    return null;
  }
  const finished = model.stats?.byEnding.get(endingId) ?? 0;
  const incoming = pathsTo(
    model,
    (target) => target.kind === "ending" && target.endingId === endingId
  );
  const lost = [
    finished > 0
      ? `${countOf(finished, "response", "responses")} finished here. ${finished === 1 ? "It keeps its" : "They keep their"} answers.`
      : null,
    removedPaths(incoming),
    incoming > 0 ? "This can’t be undone." : null,
  ].filter((line) => line !== null);
  return {
    endings: model.endings.filter(({ id }) => id !== endingId),
    kind: "ending",
    name: endingName(ending),
    previous: model.endings,
    warning: lost.length > 0 ? lost.join(" ") : null,
  };
};
