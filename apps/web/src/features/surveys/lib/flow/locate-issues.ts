import { stepName } from "@/features/surveys/lib/flow/map/elements";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type { SettingsIssues } from "@/features/surveys/lib/settings/settings-draft";
import type { FlowStepRef } from "@/store/surveys";

export interface LocatedIssue {
  key: string;
  message: string;
  /** "Step 2 · What fell short?". Nothing when it is about the survey. */
  place: string | null;
  step: FlowStepRef | null;
}

/** What stops the survey from going live, and where to fix it. */
export const blockingIssues = ({
  issues,
  questions,
}: Pick<FlowModel, "issues" | "questions">): LocatedIssue[] =>
  issues
    .filter(({ severity }) => severity === "error")
    .map(({ message, questionId, ruleId }) => {
      const index = questions.findIndex(({ _id }) => _id === questionId);
      const question = questions[index];
      return {
        key: `${questionId ?? "survey"}:${ruleId ?? ""}:${message}`,
        message,
        place: question ? `Step ${index + 1} · ${stepName(question)}` : null,
        step: question
          ? { kind: "question", questionId: question._id, ruleId }
          : null,
      };
    });

/** Mistakes in when and to whom it shows. The title is written in the bar. */
export const startIssues = (issues: SettingsIssues): LocatedIssue[] =>
  Object.entries(issues).map(([field, message]) => ({
    key: `start:${field}`,
    message,
    ...(field === "title"
      ? { place: null, step: null }
      : { place: "Start", step: { kind: "start" } }),
  }));
