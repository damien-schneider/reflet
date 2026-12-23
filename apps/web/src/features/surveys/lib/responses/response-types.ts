import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

type Queries = typeof api.surveys.queries;

export type ResponseSummary = FunctionReturnType<
  Queries["listResponses"]
>["page"][number];

export type QuestionAnswer = FunctionReturnType<
  Queries["listQuestionAnswers"]
>["page"][number];

export type ResponseDetail = NonNullable<
  FunctionReturnType<Queries["getResponse"]>
>;

export type ResponseStep = ResponseDetail["steps"][number];
export type Respondent = ResponseDetail["respondent"];
export type ResponseId = ResponseDetail["_id"];
export type ResponseStatus = ResponseDetail["status"];
