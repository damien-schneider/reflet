import { endingsOf, flowEdges } from "@reflet/survey-core";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { loadSortedQuestions } from "../respondent/public_survey";
import { assertButtonLinksSafe } from "./button_links";
import type { DraftScope, QuestionDraft } from "./draft_questions";
import { insertDraftRows, resolveDraftLinks } from "./draft_questions";
import type { StoredRule, StoredTarget } from "./flow_edit";
import { assertTargetValid, renumber } from "./flow_edit";
import { assertSettingsInRange } from "./settings_limits";

type Question = Doc<"surveyQuestions">;
type QuestionId = Id<"surveyQuestions">;

/** `null` inserts first, `undefined` appends. */
export type InsertAfter = QuestionId | null | undefined;

export interface JumpToSplit {
  questionId: QuestionId;
  /** Absent when the jump being split is the question's explicit `next`. */
  ruleId?: string;
}

export const insertIndexFor = (
  questions: readonly Question[],
  after: InsertAfter
): number => {
  if (after === null) {
    return 0;
  }
  if (after === undefined) {
    return questions.length;
  }
  const afterIndex = questions.findIndex((question) => question._id === after);
  if (afterIndex === -1) {
    throw new ConvexError("Question not found in this survey.");
  }
  return afterIndex + 1;
};

/** Where `source` goes when no rule matches, as the runtime resolves it today. */
const defaultTargetOf = (
  questions: readonly Question[],
  source: Question,
  endings: Doc<"surveys">["endings"]
): StoredTarget | undefined => {
  const edge = flowEdges(questions, endings).find(
    (candidate) => candidate.kind === "default" && candidate.from === source._id
  );
  if (edge?.target.kind === "ending") {
    return { endingId: edge.target.endingId, kind: "ending" };
  }
  const destination = questions.find(
    (question) =>
      edge?.target.kind === "question" &&
      question._id === edge.target.questionId
  );
  return destination && { kind: "question", questionId: destination._id };
};

interface SplitPlan {
  formerTarget: StoredTarget;
  rewireSource: (firstInsertedId: QuestionId) => {
    logic?: StoredRule[];
    next: StoredTarget | undefined;
  };
  source: Question;
}

/** Resolved before inserting, so the source's implicit default path is read from the original order. */
const planSplit = (
  questions: readonly Question[],
  endings: Doc<"surveys">["endings"],
  split: JumpToSplit
): SplitPlan => {
  const source = questions.find(
    (question) => question._id === split.questionId
  );
  if (!source) {
    throw new ConvexError("Question not found in this survey.");
  }
  const formerTarget =
    split.ruleId === undefined
      ? source.next
      : source.logic?.find((rule) => rule.id === split.ruleId)?.target;
  if (!formerTarget) {
    throw new ConvexError("That jump no longer exists. Reload and try again.");
  }
  if (split.ruleId === undefined) {
    return {
      formerTarget,
      rewireSource: (firstInsertedId) => ({
        next: { kind: "question", questionId: firstInsertedId },
      }),
      source,
    };
  }
  const keptDefault =
    source.next ?? defaultTargetOf(questions, source, endings);
  return {
    formerTarget,
    rewireSource: (firstInsertedId) => ({
      logic: (source.logic ?? []).map((rule) =>
        rule.id === split.ruleId
          ? {
              ...rule,
              target: { kind: "question", questionId: firstInsertedId },
            }
          : rule
      ),
      next: keptDefault,
    }),
    source,
  };
};

interface InsertInput {
  after?: InsertAfter;
  drafts: QuestionDraft[];
  splits?: JumpToSplit;
}

/** The survey's steps once the new ones are in, in order. */
interface InsertedSteps {
  endingIds: string[];
  insertedIds: QuestionId[];
  siblings: { _id: QuestionId; order: number }[];
}

/** Stores the drafts from `insertAt` on and moves the later questions down. */
const insertRowsAt = async (
  ctx: MutationCtx,
  survey: Doc<"surveys">,
  {
    drafts,
    insertAt,
    questions,
  }: { drafts: QuestionDraft[]; insertAt: number; questions: Question[] }
): Promise<InsertedSteps> => {
  const insertedIds = await insertDraftRows(ctx, {
    drafts,
    firstOrder: insertAt,
    organizationId: survey.organizationId,
    surveyId: survey._id,
  });
  const ordered = [
    ...questions.slice(0, insertAt),
    ...insertedIds.map((_id, index) => ({ _id, order: insertAt + index })),
    ...questions.slice(insertAt),
  ];
  await renumber(ctx, ordered);
  return {
    endingIds: endingsOf(survey.endings).map((ending) => ending.id),
    insertedIds,
    siblings: ordered.map(({ _id }, order) => ({ _id, order })),
  };
};

interface StepLinks {
  logic?: StoredRule[];
  next: StoredTarget | undefined;
  questionId: QuestionId;
}

const patchWithValidJumps = async (
  ctx: MutationCtx,
  { endingIds, siblings }: InsertedSteps,
  { questionId, ...links }: StepLinks
): Promise<void> => {
  const fromOrder = siblings.findIndex(({ _id }) => _id === questionId);
  const targets = [
    ...(links.logic ?? []).map((rule) => rule.target),
    ...(links.next ? [links.next] : []),
  ];
  for (const target of targets) {
    assertTargetValid(target, { endingIds, fromOrder, siblings });
  }
  await ctx.db.patch(questionId, links);
};

/** The jumps of the new steps. The last one goes where a split jump used to. */
const linksOfDrafts = (
  drafts: readonly QuestionDraft[],
  { endingIds, insertedIds }: InsertedSteps,
  formerTarget: StoredTarget | undefined
): StepLinks[] => {
  const scope: DraftScope = {
    draftLabel: "New step",
    endingIds,
    fallbackEndingId: endingIds[0],
    questionIds: insertedIds,
  };
  return drafts.flatMap((draft, index) => {
    const questionId = insertedIds[index];
    const { logic, next: ownNext } = resolveDraftLinks(draft, index, scope);
    const isLast = index === drafts.length - 1;
    const next = isLast && !draft.next ? formerTarget : ownNext;
    return questionId && (logic || next) ? [{ logic, next, questionId }] : [];
  });
};

/**
 * Inserts the drafts as consecutive steps with their jumps, optionally routing an
 * existing jump through them; any invalid target rejects the whole insert.
 */
export const insertStepsIntoSurvey = async (
  ctx: MutationCtx,
  survey: Doc<"surveys">,
  { after, drafts, splits }: InsertInput
): Promise<QuestionId[]> => {
  if (drafts.length === 0) {
    throw new ConvexError("Add at least one step.");
  }
  const configs = drafts.map((draft) => draft.config);
  assertButtonLinksSafe({ configs });
  assertSettingsInRange({ configs });
  const questions = await loadSortedQuestions(ctx, survey._id);
  const insertAt = insertIndexFor(questions, after);
  const split = splits && planSplit(questions, survey.endings, splits);

  const steps = await insertRowsAt(ctx, survey, {
    drafts,
    insertAt,
    questions,
  });
  for (const links of linksOfDrafts(drafts, steps, split?.formerTarget)) {
    await patchWithValidJumps(ctx, steps, links);
  }
  const [firstInsertedId] = steps.insertedIds;
  if (split && firstInsertedId) {
    await patchWithValidJumps(ctx, steps, {
      ...split.rewireSource(firstInsertedId),
      questionId: split.source._id,
    });
  }
  return steps.insertedIds;
};
