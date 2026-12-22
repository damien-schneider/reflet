import type {
  Id,
  TableNames,
} from "@reflet/backend/convex/_generated/dataModel";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type { SurveyListItem } from "@/features/surveys/lib/list/survey-groups";
import type { ResponseId } from "@/features/surveys/lib/responses/response-types";
import type {
  QuestionStat,
  ResultQuestion,
  SurveyAnalytics,
} from "@/features/surveys/lib/results/analytics-types";

const isId = <Table extends TableNames>(value: string): value is Id<Table> =>
  value.length > 0;

const toId = <Table extends TableNames>(value: string): Id<Table> => {
  if (!isId<Table>(value)) {
    throw new Error("An id is never empty");
  }
  return value;
};

export const questionId = (value: string): ResultQuestion["_id"] => toId(value);

export const responseId = (value: string): ResponseId => toId(value);

export const aQuestion = (
  id: string,
  overrides: Omit<Partial<ResultQuestion>, "_id"> = {}
): ResultQuestion => ({
  _id: questionId(id),
  config: undefined,
  description: undefined,
  logic: undefined,
  next: undefined,
  order: 0,
  required: true,
  title: `Question ${id}`,
  type: "text",
  ...overrides,
});

export const aSurvey = (
  questions: ResultQuestion[],
  overrides: Partial<FlowSurvey> = {}
): FlowSurvey => ({
  _id: toId("survey"),
  canEdit: true,
  completedCount: 0,
  completionRate: 0,
  createdAt: 0,
  createdBy: "user",
  description: undefined,
  display: { frequency: "once" },
  endings: [{ id: "default", title: "Thank you!" }],
  endsAt: undefined,
  linkEnabled: false,
  maxResponses: undefined,
  organizationId: toId("org"),
  questions: questions.map((question, order) => ({ ...question, order })),
  responseCount: 0,
  startsAt: undefined,
  status: "active",
  title: "Customer loyalty",
  triggerConfig: undefined,
  triggerType: "manual",
  updatedAt: 0,
  ...overrides,
});

export const aStat = (
  question: Pick<ResultQuestion, "_id" | "order" | "title" | "type">,
  overrides: Partial<QuestionStat> = {}
): QuestionStat => {
  const { answered = 0, left = 0, skipped = 0, stillAnswering = 0 } = overrides;
  return {
    answered,
    dropOffs: left + stillAnswering,
    left,
    order: question.order,
    questionId: question._id,
    reached: answered + left + stillAnswering,
    seen: answered + left + skipped + stillAnswering,
    skipped,
    stillAnswering,
    title: question.title,
    type: question.type,
    ...overrides,
  };
};

export const someAnalytics = (
  overrides: Partial<SurveyAnalytics> = {}
): SurveyAnalytics => ({
  abandonedResponses: 0,
  completedResponses: 0,
  completionRate: 0,
  endings: [{ count: 0, endingId: "default", title: "Thank you!" }],
  firstResponseAt: null,
  inProgressResponses: 0,
  isTotalCapped: false,
  medianCompletionMs: null,
  nps: null,
  period: "all",
  questionStats: [],
  responsesByDay: [],
  sampledResponses: null,
  totalResponses: 0,
  weekOverWeek: null,
  ...overrides,
});

/** One count per value, from the lowest of the scale up. */
export const countsFrom = (
  first: number,
  counts: readonly number[]
): NonNullable<QuestionStat["distribution"]> =>
  counts.map((count, index) => ({ count, label: String(first + index) }));

export const aListItem = (
  overrides: Omit<Partial<SurveyListItem>, "_id"> & { id?: string } = {}
): SurveyListItem => {
  const { id = "survey", ...rest } = overrides;
  return {
    _id: toId(id),
    completedCount: 0,
    completionRate: 0,
    createdAt: 0,
    description: undefined,
    endsAt: undefined,
    linkEnabled: false,
    questionCount: 1,
    responseCount: 0,
    responsesLast7Days: { count: 0, isCapped: false },
    startsAt: undefined,
    status: "draft",
    title: `Survey ${id}`,
    triggerType: "manual",
    updatedAt: 0,
    ...rest,
  };
};
