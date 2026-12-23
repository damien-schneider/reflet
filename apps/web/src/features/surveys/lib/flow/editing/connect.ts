import { flowIssues, takesAnswer } from "@reflet/survey-core";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import { newRule } from "@/features/surveys/lib/flow/rules";
import type {
  QuestionId,
  QuestionRule,
  QuestionTarget,
  SurveyQuestion,
} from "@/store/surveys";

type Plan =
  | { kind: "problem"; message: string }
  | {
      kind: "next";
      patch: { next: QuestionTarget };
      questionId: QuestionId;
    }
  | {
      kind: "rule";
      patch: { logic: QuestionRule[] };
      questionId: QuestionId;
      ruleId: string;
    };

const targetForNode = (
  model: FlowModel,
  nodeId: string
): QuestionTarget | null => {
  const question = model.questions.find((q) => q._id === nodeId);
  if (question) {
    return { kind: "question", questionId: question._id };
  }
  const node = model.layout.find((candidate) => candidate.id === nodeId);
  return node?.kind === "ending"
    ? { endingId: node.endingId, kind: "ending" }
    : null;
};

/** What would break if `source` led to `target`. Known problems don't count. */
const jumpProblem = (
  model: FlowModel,
  source: SurveyQuestion,
  target: QuestionTarget
): string | null => {
  const known = new Set(
    model.issuesByQuestion.get(source._id)?.map((issue) => issue.message)
  );
  const withJump = model.questions.map((q) =>
    q._id === source._id ? { ...q, logic: [], next: target } : q
  );
  const problem = flowIssues(withJump, model.endings).find(
    (issue) =>
      issue.questionId === source._id &&
      issue.ruleId === undefined &&
      !known.has(issue.message)
  );
  return problem?.message ?? null;
};

/**
 * What a line drawn from one step to another means: a new branch for a question,
 * the way on for a statement, which has no answer to branch on.
 */
export const planConnection = (
  model: FlowModel,
  sourceId: string,
  targetNodeId: string
): Plan | null => {
  const source = model.questions.find((q) => q._id === sourceId);
  const target = targetForNode(model, targetNodeId);
  if (!(source && target)) {
    return null;
  }
  const message = jumpProblem(model, source, target);
  if (message) {
    return { kind: "problem", message };
  }
  const questionId = source._id;
  if (!takesAnswer(source.type)) {
    return { kind: "next", patch: { next: target }, questionId };
  }
  const rule = newRule(source, target);
  return {
    kind: "rule",
    patch: { logic: [...(source.logic ?? []), rule] },
    questionId,
    ruleId: rule.id,
  };
};
