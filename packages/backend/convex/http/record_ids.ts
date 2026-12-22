import type { Infer } from "convex/values";
import { ConvexError, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { internalQuery } from "../_generated/server";
import { strArr } from "./helpers";

const recordTable = v.union(
  v.literal("comments"),
  v.literal("duplicatePairs"),
  v.literal("feedback"),
  v.literal("feedbackScreenshots"),
  v.literal("invitations"),
  v.literal("milestones"),
  v.literal("organizationStatuses"),
  v.literal("releases"),
  v.literal("surveys"),
  v.literal("tags")
);

type RecordTable = Infer<typeof recordTable>;

/** What the id fields of a request body name. */
const FIELD_TABLES = {
  commentId: "comments",
  feedbackId: "feedback",
  invitationId: "invitations",
  milestoneId: "milestones",
  pairId: "duplicatePairs",
  parentId: "comments",
  releaseId: "releases",
  screenshotId: "feedbackScreenshots",
  sourceFeedbackId: "feedback",
  statusId: "organizationStatuses",
  surveyId: "surveys",
  tagId: "tags",
  targetFeedbackId: "feedback",
} as const satisfies Record<string, RecordTable>;

type IdField = keyof typeof FIELD_TABLES;
type FieldId<F extends IdField> = Id<(typeof FIELD_TABLES)[F]>;

/**
 * Convex refuses the id of another table with an error it hides from callers,
 * so an id from outside is read here before any function takes it.
 */
export const normalize = internalQuery({
  args: { id: v.string(), table: recordTable },
  handler: async (ctx, args): Promise<string | null> =>
    ctx.db.normalizeId(args.table, args.id),
  returns: v.union(v.string(), v.null()),
});

interface Given {
  /** What the caller calls it, for the error. */
  name: string;
  value: unknown;
}

const isIdOf = <T extends RecordTable>(id: string | null): id is Id<T> =>
  id !== null;

const isMissing = (value: unknown): boolean =>
  value === undefined || value === null || value === "";

/** Whether the record exists and is theirs is for the function that takes it. */
export async function requireId<T extends RecordTable>(
  ctx: ActionCtx,
  table: T,
  { name, value }: Given
): Promise<Id<T>> {
  if (isMissing(value)) {
    throw new ConvexError(`Missing required field: ${name}`);
  }
  const id: string | null =
    typeof value === "string"
      ? await ctx.runQuery(internal.http.record_ids.normalize, {
          id: value,
          table,
        })
      : null;
  if (!isIdOf<T>(id)) {
    throw new ConvexError(`Invalid ${name}`);
  }
  return id;
}

export const optionalId = async <T extends RecordTable>(
  ctx: ActionCtx,
  table: T,
  given: Given
): Promise<Id<T> | undefined> =>
  isMissing(given.value) ? undefined : await requireId(ctx, table, given);

type Body = Record<string, unknown>;

/** Leaves out what is no list of ids, as the other optional fields do. */
export async function tagIds(
  ctx: ActionCtx,
  body: Body,
  name: "addTagIds" | "removeTagIds" | "tagIds"
): Promise<Id<"tags">[] | undefined> {
  const values = strArr(body[name]);
  return (
    values &&
    (await Promise.all(
      values.map((value) => requireId(ctx, "tags", { name, value }))
    ))
  );
}

export const bodyId = async <F extends IdField>(
  ctx: ActionCtx,
  body: Body,
  name: F
): Promise<FieldId<F>> =>
  await requireId(ctx, FIELD_TABLES[name], { name, value: body[name] });

export const optionalBodyId = async <F extends IdField>(
  ctx: ActionCtx,
  body: Body,
  name: F
): Promise<FieldId<F> | undefined> =>
  await optionalId(ctx, FIELD_TABLES[name], { name, value: body[name] });
