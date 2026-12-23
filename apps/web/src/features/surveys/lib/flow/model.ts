import type { api } from "@reflet/backend/convex/_generated/api";
import type { FlowIssue, SurveyEnding } from "@reflet/survey-core";
import { flowIssues, hasBlockingIssues } from "@reflet/survey-core";
import type { FunctionReturnType } from "convex/server";
import type { FlowConnection } from "@/features/surveys/lib/flow/map/connections";
import { flowConnections } from "@/features/surveys/lib/flow/map/connections";
import type { FlowSlot } from "@/features/surveys/lib/flow/map/layout";
import { layoutSurveyFlow } from "@/features/surveys/lib/flow/map/layout";
import type { SurveyQuestion } from "@/store/surveys";

export type FlowSurvey = NonNullable<
  FunctionReturnType<typeof api.surveys.queries.get>
>;

export type SurveyAnalytics = FunctionReturnType<
  typeof api.surveys.analytics.getAnalytics
>;

export interface QuestionStats {
  answered: number;
  /** Closed it here, or gave no answer for half an hour. */
  left: number;
  reached: number;
  /** Answered something in the last half hour, so they may still go on. */
  stillAnswering: number;
}

interface FlowStats {
  byEnding: ReadonlyMap<string, number>;
  byQuestion: ReadonlyMap<string, QuestionStats>;
  started: number;
}

export interface FlowModel {
  connections: FlowConnection[];
  endings: SurveyEnding[];
  hasBlockingIssues: boolean;
  issues: FlowIssue[];
  issuesByQuestion: ReadonlyMap<string, FlowIssue[]>;
  layout: FlowSlot[];
  questions: SurveyQuestion[];
  /** Present once the survey has at least one response. */
  stats: FlowStats | null;
  survey: FlowSurvey;
}

const statsFrom = (
  analytics: SurveyAnalytics | undefined
): FlowStats | null => {
  if (!analytics || analytics.totalResponses === 0) {
    return null;
  }
  return {
    byEnding: new Map(
      analytics.endings.map((ending) => [ending.endingId, ending.count])
    ),
    byQuestion: new Map(
      analytics.questionStats.map((stat) => [
        stat.questionId,
        {
          answered: stat.answered,
          left: stat.left,
          reached: stat.reached,
          stillAnswering: stat.stillAnswering,
        },
      ])
    ),
    started: analytics.sampledResponses ?? analytics.totalResponses,
  };
};

export const buildFlowModel = (
  survey: FlowSurvey,
  analytics: SurveyAnalytics | undefined
): FlowModel => {
  const { endings, questions } = survey;
  const issues = flowIssues(questions, endings);
  const issuesByQuestion = new Map<string, FlowIssue[]>();
  for (const issue of issues) {
    if (issue.questionId) {
      issuesByQuestion.set(issue.questionId, [
        ...(issuesByQuestion.get(issue.questionId) ?? []),
        issue,
      ]);
    }
  }
  return {
    connections: flowConnections(questions, endings),
    endings,
    hasBlockingIssues: hasBlockingIssues(issues),
    issues,
    issuesByQuestion,
    layout: layoutSurveyFlow(questions, endings),
    questions,
    stats: statsFrom(analytics),
    survey,
  };
};
