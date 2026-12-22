import type { ResponseStatus } from "@/features/surveys/lib/responses/response-types";
import { STATUS_WORDS } from "@/features/surveys/lib/responses/response-words";
import type { ResultQuestion } from "@/features/surveys/lib/results/analytics-types";

export type StatusChoice = ResponseStatus | "all";

export const STATUS_CHOICES: readonly {
  label: string;
  value: StatusChoice;
}[] = [
  { label: "Everyone", value: "all" },
  { label: STATUS_WORDS.completed, value: "completed" },
  { label: STATUS_WORDS.in_progress, value: "in_progress" },
  { label: STATUS_WORDS.abandoned, value: "abandoned" },
];

export interface ResponsesAddress {
  /** Every answer to this one question, instead of whole responses. */
  question: ResultQuestion | null;
  /** As typed in the address: it may not exist. */
  responseId: string | null;
  status: StatusChoice;
}

/** Statements are read, not answered. */
export const answerableQuestions = (
  questions: readonly ResultQuestion[]
): ResultQuestion[] => questions.filter(({ type }) => type !== "statement");

export const readResponsesAddress = (
  params: Pick<URLSearchParams, "get">,
  questions: readonly ResultQuestion[]
): ResponsesAddress => ({
  question:
    answerableQuestions(questions).find(
      ({ _id }) => _id === params.get("question")
    ) ?? null,
  responseId: params.get("response"),
  status:
    STATUS_CHOICES.find(({ value }) => value === params.get("status"))?.value ??
    "all",
});

export const responsesQuery = ({
  question,
  responseId,
  status,
}: ResponsesAddress): string => {
  const params = new URLSearchParams();
  if (question) {
    params.set("question", question._id);
  } else if (status !== "all") {
    params.set("status", status);
  }
  if (responseId) {
    params.set("response", responseId);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
};
