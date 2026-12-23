import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { DemoContext } from "./people";
import { customerId, DAY, HOUR } from "./people";

type AnswerValue = Doc<"surveyAnswers">["value"];
type DemoQuestion = Pick<
  Doc<"surveyQuestions">,
  "config" | "required" | "title" | "type"
> & {
  /** Answers given in turn; undefined means the person skipped it. */
  answers: (AnswerValue | undefined)[];
};

const RESPONSE_COUNT = 57;
/** Every seventh person stops at the comment. */
const LEAVES_EVERY = 7;
const COMMENT_INDEX = 2;

const QUESTIONS: DemoQuestion[] = [
  {
    answers: [9, 10, 8, 7, 9, 4, 10, 6, 9, 8, 10, 3, 9],
    config: {
      maxLabel: "Very likely",
      maxValue: 10,
      minLabel: "Not likely",
      minValue: 0,
    },
    required: true,
    title: "How likely are you to recommend Acme to a colleague?",
    type: "nps",
  },
  {
    answers: [5, 4, 4, 5, 3, 5, 4, 2, 5, 4, 5],
    config: { maxValue: 5, minValue: 1, ratingStyle: "star" },
    required: true,
    title: "How is the new report builder?",
    type: "rating",
  },
  {
    answers: [
      "Setup took ten minutes. I was ready for a whole afternoon.",
      undefined,
      "I’d like the report to include last year’s numbers next to this year’s.",
      undefined,
      undefined,
      "The Monday email replaced a meeting.",
      "Choosing dates on my phone is still fiddly.",
      undefined,
    ],
    config: { maxLength: 500, placeholder: "Anything you’d change?" },
    required: false,
    title: "What would make it better?",
    type: "text",
  },
  {
    answers: [
      ["Email", "Link"],
      ["Email"],
      ["PDF", "Email"],
      ["Link"],
      ["Email", "PDF"],
    ],
    config: { allowOther: true, choices: ["Email", "Link", "PDF", "Slack"] },
    required: true,
    title: "How do you share reports?",
    type: "multiple_choice",
  },
  {
    answers: [true, true, false, true, true, true],
    config: undefined,
    required: true,
    title: "Can we contact you about your answers?",
    type: "boolean",
  },
];

const insertQuestions = async (
  ctx: MutationCtx,
  demo: DemoContext,
  surveyId: Id<"surveys">
): Promise<Id<"surveyQuestions">[]> => {
  const ids: Id<"surveyQuestions">[] = [];
  for (const [
    order,
    { answers: _answers, ...question },
  ] of QUESTIONS.entries()) {
    ids.push(
      await ctx.db.insert("surveyQuestions", {
        ...question,
        order,
        organizationId: demo.organizationId,
        surveyId,
      })
    );
  }
  return ids;
};

interface ResponseOptions {
  index: number;
  questionIds: Id<"surveyQuestions">[];
  surveyId: Id<"surveys">;
}

const insertResponse = async (
  ctx: MutationCtx,
  demo: DemoContext,
  { index, questionIds, surveyId }: ResponseOptions
) => {
  const startedAt = demo.now - (index * 12 + 3) * HOUR;
  const leaves = index % LEAVES_EVERY === LEAVES_EVERY - 1;
  const responseId = await ctx.db.insert("surveyResponses", {
    channel: index % 3 === 0 ? "link" : "in_app",
    completedAt: leaves ? undefined : startedAt + 90_000,
    externalUserId:
      index < 50 ? customerId(demo.customers, `voter-${index}`) : undefined,
    organizationId: demo.organizationId,
    respondentId: `demo-${index}`,
    startedAt,
    status: leaves ? "abandoned" : "completed",
    surveyId,
  });
  for (const [order, question] of QUESTIONS.entries()) {
    const value = question.answers[index % question.answers.length];
    const questionId = questionIds[order];
    if (
      questionId &&
      value !== undefined &&
      !(leaves && order >= COMMENT_INDEX)
    ) {
      await ctx.db.insert("surveyAnswers", {
        answeredAt: startedAt + order * 15_000,
        organizationId: demo.organizationId,
        questionId,
        responseId,
        surveyId,
        value,
      });
    }
  }
};

export const seedSurveys = async (ctx: MutationCtx, demo: DemoContext) => {
  const completed = RESPONSE_COUNT - Math.floor(RESPONSE_COUNT / LEAVES_EVERY);
  const base = {
    createdBy: demo.ownerId,
    organizationId: demo.organizationId,
    triggerConfig: { sampleRate: 100 },
    triggerType: "page_visit" as const,
    updatedAt: demo.now - DAY,
  };
  const surveyId = await ctx.db.insert("surveys", {
    ...base,
    completedCount: completed,
    completionRate: Math.round((completed / RESPONSE_COUNT) * 100),
    createdAt: demo.now - 30 * DAY,
    description: "Asked after the second visit to Reports.",
    linkEnabled: true,
    responseCount: RESPONSE_COUNT,
    status: "active",
    title: "Reports, one month in",
  });
  const questionIds = await insertQuestions(ctx, demo, surveyId);
  for (const index of Array.from({ length: RESPONSE_COUNT }, (_, i) => i)) {
    await insertResponse(ctx, demo, { index, questionIds, surveyId });
  }
  await ctx.db.insert("surveys", {
    ...base,
    completionRate: 0,
    createdAt: demo.now - 2 * DAY,
    responseCount: 0,
    status: "draft",
    title: "Why did you leave?",
  });
};
