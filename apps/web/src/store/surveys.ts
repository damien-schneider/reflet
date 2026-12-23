import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type {
  SurveyQuestion as CoreSurveyQuestion,
  FlowTarget,
  LogicRule,
} from "@reflet/survey-core";
import type { SavedAnswer } from "@reflet/survey-core/client";
import { atom } from "jotai";
import { z } from "zod";
import { tabAtom } from "@/store/tab-atom";

export type SurveyStatus = "draft" | "active" | "paused" | "closed";

export type SurveyStatusFilter = "all" | SurveyStatus;

export type QuestionId = Id<"surveyQuestions">;
export type SurveyQuestion = CoreSurveyQuestion<QuestionId>;
export type QuestionTarget = FlowTarget<QuestionId>;
export type QuestionRule = LogicRule<QuestionId>;

export type FlowStepRef =
  | { kind: "start" }
  | {
      /** Just added, so its words are ready to be typed over. */
      isNew?: boolean;
      kind: "question";
      questionId: QuestionId;
      ruleId?: string;
    }
  | { kind: "ending"; endingId: string };

export const selectedFlowStepAtom = atom<FlowStepRef | null>(null);

/** Node id the canvas should scroll into view once it is rendered. */
export const flowRevealRequestAtom = atom<string | null>(null);

export const flowPreviewOpenAtom = atom(false);

const savedAnswer = z.object({
  questionId: z.string(),
  value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
});

/** What a respondent was writing and did not send yet, by survey. */
export const unsentAnswersAtom = tabAtom<Readonly<Record<string, SavedAnswer>>>(
  "reflet:unsent-survey-answers",
  z.record(z.string(), savedAnswer),
  {}
);
