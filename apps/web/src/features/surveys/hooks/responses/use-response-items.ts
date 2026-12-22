import { api } from "@reflet/backend/convex/_generated/api";
import type { PaginationStatus } from "convex/react";
import { usePaginatedQuery } from "convex/react";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type {
  QuestionAnswer,
  Respondent,
  ResponseId,
  ResponseStatus,
  ResponseSummary,
} from "@/features/surveys/lib/responses/response-types";
import type { ResponseLine } from "@/features/surveys/lib/responses/response-words";
import {
  answerWords,
  responseLine,
} from "@/features/surveys/lib/responses/response-words";
import type { ResponsesAddress } from "@/features/surveys/lib/responses/responses-address";
import type { ResultQuestion } from "@/features/surveys/lib/results/analytics-types";

const PAGE_SIZE = 25;

/** A row of the list, whether it stands for a person or for one answer. */
export interface ResponseItem {
  at: number;
  id: ResponseId;
  line: ResponseLine;
  respondent: Respondent;
  status: ResponseStatus;
}

export interface ResponseItems {
  items: ResponseItem[];
  loadMore: () => void;
  pagination: PaginationStatus;
}

const itemOfResponse = (
  response: ResponseSummary,
  questions: readonly ResultQuestion[]
): ResponseItem => ({
  at: response.startedAt,
  id: response._id,
  line: responseLine(response, questions),
  respondent: response.respondent,
  status: response.status,
});

const itemOfAnswer = (
  answer: QuestionAnswer,
  { config, type }: ResultQuestion
): ResponseItem => ({
  at: answer.answeredAt,
  id: answer.responseId,
  line: {
    isAnswer: true,
    text: answerWords({ config, type, value: answer.value }),
  },
  respondent: answer.respondent,
  status: answer.responseStatus,
});

/** Newest first, 25 at a time: whole responses, or the answers to one question. */
export function useResponseItems(
  survey: FlowSurvey,
  { question, status }: Pick<ResponsesAddress, "question" | "status">
): ResponseItems {
  const responses = usePaginatedQuery(
    api.surveys.queries.listResponses,
    question
      ? "skip"
      : {
          status: status === "all" ? undefined : status,
          surveyId: survey._id,
        },
    { initialNumItems: PAGE_SIZE }
  );
  const answers = usePaginatedQuery(
    api.surveys.queries.listQuestionAnswers,
    question ? { questionId: question._id } : "skip",
    { initialNumItems: PAGE_SIZE }
  );

  if (question) {
    return {
      items: answers.results.map((answer) => itemOfAnswer(answer, question)),
      loadMore: () => answers.loadMore(PAGE_SIZE),
      pagination: answers.status,
    };
  }
  return {
    items: responses.results.map((response) =>
      itemOfResponse(response, survey.questions)
    ),
    loadMore: () => responses.loadMore(PAGE_SIZE),
    pagination: responses.status,
  };
}
