import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";

/**
 * Nobody says goodbye to a survey, so this long without an answer means the
 * person left. The status of the response is the only place that says it: the
 * editor, the results, the list and the export all read it from there.
 */
const LEFT_AFTER_MS = 30 * 60 * 1000;
const RESPONSES_PER_BATCH = 100;

const lastActiveAt = async (
  ctx: MutationCtx,
  response: Doc<"surveyResponses">
): Promise<number> => {
  const answers = await ctx.db
    .query("surveyAnswers")
    .withIndex("by_response", (q) => q.eq("responseId", response._id))
    .collect();
  return Math.max(
    response.startedAt,
    ...answers.map(({ answeredAt }) => answeredAt)
  );
};

export const markPeopleWhoLeft = async (
  ctx: MutationCtx,
  cursor: string | null
): Promise<{ abandoned: number; nextCursor: string | null }> => {
  const cutoff = Date.now() - LEFT_AFTER_MS;
  const unfinished = await ctx.db
    .query("surveyResponses")
    .withIndex("by_status_started", (q) =>
      q.eq("status", "in_progress").lt("startedAt", cutoff)
    )
    .paginate({ cursor, numItems: RESPONSES_PER_BATCH });
  let abandoned = 0;
  for (const response of unfinished.page) {
    if ((await lastActiveAt(ctx, response)) < cutoff) {
      await ctx.db.patch(response._id, { status: "abandoned" });
      abandoned += 1;
    }
  }
  return {
    abandoned,
    nextCursor: unfinished.isDone ? null : unfinished.continueCursor,
  };
};

/** Somebody who left may come back. Somebody who closed the survey is done. */
export const isOpenToAnswers = ({
  dismissedAt,
  status,
}: Pick<Doc<"surveyResponses">, "dismissedAt" | "status">): boolean =>
  status !== "completed" && dismissedAt === undefined;
