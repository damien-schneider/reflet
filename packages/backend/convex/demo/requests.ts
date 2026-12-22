import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import type { DemoContext } from "./people";
import { customerId, DAY, HOUR } from "./people";
import type { DemoRequest } from "./request_data";
import { DEMO_REQUESTS } from "./request_data";

type RequestId = Id<"feedback">;
export type DemoRequestIds = Map<string, RequestId>;

interface SeedRequestOptions {
  demo: DemoContext;
  request: DemoRequest;
  stageId?: Id<"organizationStatuses">;
}

const insertRequest = async (
  ctx: MutationCtx,
  { demo, request, stageId }: SeedRequestOptions
): Promise<RequestId> => {
  const createdAt = demo.now - request.daysAgo * DAY;
  const against = request.against ?? 0;
  return await ctx.db.insert("feedback", {
    commentCount: request.replies?.length ?? 0,
    completedAt:
      request.status === "completed" ? demo.now - 20 * DAY : undefined,
    createdAt,
    description: request.description,
    externalUserId: customerId(demo.customers, request.asker),
    isApproved: !request.waitsForApproval,
    isPinned: false,
    organizationId: demo.organizationId,
    organizationStatusId: stageId,
    priority: request.priority,
    source: "widget",
    status: request.status,
    title: request.title,
    updatedAt: demo.now - (request.replies?.[0]?.hoursAgo ?? 0) * HOUR,
    voteCount: request.votes - against,
  });
};

const insertVotes = async (
  ctx: MutationCtx,
  { demo, request }: SeedRequestOptions,
  feedbackId: RequestId
) => {
  const against = request.against ?? 0;
  const voters = [
    request.asker,
    ...[...demo.customers.keys()].filter((key) => key !== request.asker),
  ].slice(0, request.votes + against);
  for (const [index, key] of voters.entries()) {
    await ctx.db.insert("feedbackVotes", {
      createdAt: demo.now - (request.daysAgo * DAY * index) / voters.length,
      externalUserId: customerId(demo.customers, key),
      feedbackId,
      voteType: index < request.votes ? "upvote" : "downvote",
    });
  }
};

const insertReplies = async (
  ctx: MutationCtx,
  { demo, request }: SeedRequestOptions,
  feedbackId: RequestId
) => {
  for (const reply of request.replies ?? []) {
    const createdAt = demo.now - reply.hoursAgo * HOUR;
    const author =
      reply.by === "team"
        ? { authorId: demo.ownerId }
        : { externalUserId: customerId(demo.customers, reply.by) };
    await ctx.db.insert("comments", {
      ...author,
      body: reply.text,
      createdAt,
      feedbackId,
      isOfficial: false,
      updatedAt: createdAt,
    });
  }
};

export const seedRequests = async (
  ctx: MutationCtx,
  demo: DemoContext
): Promise<DemoRequestIds> => {
  const stages = await ctx.db
    .query("organizationStatuses")
    .withIndex("by_organization", (q) =>
      q.eq("organizationId", demo.organizationId)
    )
    .take(50);
  const tags = await ctx.db
    .query("tags")
    .withIndex("by_organization", (q) =>
      q.eq("organizationId", demo.organizationId)
    )
    .take(50);

  const ids: DemoRequestIds = new Map();
  for (const request of DEMO_REQUESTS) {
    const stage = stages.find(
      ({ semanticStatus }) => semanticStatus === request.status
    );
    const options = { demo, request, stageId: stage?._id };
    const feedbackId = await insertRequest(ctx, options);
    await insertVotes(ctx, options, feedbackId);
    await insertReplies(ctx, options, feedbackId);
    for (const tag of tags.filter(({ slug }) => request.tags.includes(slug))) {
      await ctx.db.insert("feedbackTags", { feedbackId, tagId: tag._id });
    }
    ids.set(request.key, feedbackId);
  }
  return ids;
};

export const requestId = (ids: DemoRequestIds, key: string): RequestId => {
  const id = ids.get(key);
  if (!id) {
    throw new Error(`Unknown demo request: ${key}`);
  }
  return id;
};
