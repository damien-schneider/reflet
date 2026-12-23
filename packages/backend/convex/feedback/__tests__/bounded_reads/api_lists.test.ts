/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { internal } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import type { MutationCtx } from "../../../_generated/server";
import { seedFeedback, seedOrganization } from "../../../test.fixtures";
import { setupTest } from "../../../test.helpers";

const MORE_THAN_READ = 5100;
const MAX_READ = 5000;

const seedStage = (
  ctx: MutationCtx,
  organizationId: Doc<"organizations">["_id"],
  stage: Pick<Doc<"organizationStatuses">, "name" | "order" | "semanticStatus">
) =>
  ctx.db.insert("organizationStatuses", {
    ...stage,
    color: "blue",
    createdAt: Date.now(),
    organizationId,
    updatedAt: Date.now(),
  });

const setup = async (options: { maxDocumentsRead?: number } = {}) => {
  const t = setupTest(options);
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    return {
      next: await seedStage(ctx, organizationId, {
        name: "Next up",
        order: 1,
        semanticStatus: "planned",
      }),
      organizationId,
      review: await seedStage(ctx, organizationId, {
        name: "In review",
        order: 0,
        semanticStatus: "open",
      }),
    };
  });
  const { organizationId } = ids;
  const add = (request: Partial<Doc<"feedback">>) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, request));
  const addMany = (count: number, request: Partial<Doc<"feedback">>) =>
    t.run(async (ctx) => {
      for (let index = 0; index < count; index++) {
        await seedFeedback(ctx, organizationId, request);
      }
    });
  const list = async (
    filter: Partial<
      typeof internal.feedback.api_public_list.listFeedbackByOrganization._args
    > = {}
  ) => {
    const { hasMore, items, total } = await t.query(
      internal.feedback.api_public_list.listFeedbackByOrganization,
      { organizationId, ...filter }
    );
    return { hasMore, titles: items.map(({ title }) => title), total };
  };
  const roadmap = async () => {
    const result = await t.query(
      internal.feedback.api_public.getRoadmapByOrganization,
      { organizationId }
    );
    return result?.lanes.map(({ items, name }) => ({
      name,
      titles: items.map(({ title }) => title),
    }));
  };
  return { ...ids, add, addMany, list, roadmap, t };
};

describe("the list of the API", () => {
  test("keeps its order, filters and pages", async () => {
    const { add, list, next, organizationId, review, t } = await setup();
    const planned = { organizationStatusId: next, status: "planned" as const };
    await add({ title: "Two", voteCount: 2 });
    await add({ ...planned, title: "Five", voteCount: 5 });
    await add({ title: "Also two", voteCount: 2 });
    const pinnedId = await add({ isPinned: true, title: "Pinned" });
    await add({ deletedAt: 1, title: "Deleted" });
    await add({ isMerged: true, title: "Merged" });
    await add({ isInternal: true, title: "Team only", voteCount: 9 });
    await add({ organizationStatusId: review, title: "Review", voteCount: 1 });
    const tagId = await t.run(async (ctx) => {
      const id = await ctx.db.insert("tags", {
        color: "blue",
        createdAt: 1,
        name: "Bug",
        organizationId,
        slug: "bug",
        updatedAt: 1,
      });
      await ctx.db.insert("feedbackTags", { feedbackId: pinnedId, tagId: id });
      return id;
    });

    expect(await list()).toEqual({
      hasMore: false,
      titles: ["Pinned", "Five", "Two", "Also two", "Review"],
      total: 5,
    });
    expect(await list({ limit: 2, offset: 1 })).toEqual({
      hasMore: true,
      titles: ["Five", "Two"],
      total: 5,
    });
    expect((await list({ includePrivateContext: true })).total).toBe(6);
    expect((await list({ status: "planned" })).titles).toEqual(["Five"]);
    expect((await list({ statusId: review })).titles).toEqual(["Review"]);
    expect((await list({ includePrivateContext: true, tagId })).titles).toEqual(
      ["Pinned"]
    );
    expect((await list({ search: "two" })).titles).toEqual(["Two", "Also two"]);
  });

  test("does not answer for a stage of another workspace", async () => {
    const { list, t } = await setup();
    const statusId = await t.run(async (ctx) => {
      const otherId = await seedOrganization(ctx, { slug: "other" });
      const id = await seedStage(ctx, otherId, {
        name: "Theirs",
        order: 0,
        semanticStatus: "open",
      });
      await seedFeedback(ctx, otherId, { organizationStatusId: id });
      return id;
    });

    expect((await list({ statusId })).total).toBe(0);
  });

  test("reads the 5,000 newest requests of a very large workspace", async () => {
    const { add, addMany, list } = await setup({
      maxDocumentsRead: MAX_READ + 200,
    });
    await add({ title: "Oldest", voteCount: 99 });
    await addMany(MORE_THAN_READ, {});
    await add({ title: "Newest", voteCount: 9 });

    const { titles, total } = await list();
    expect(titles[0]).toBe("Newest");
    expect(total).toBe(MAX_READ);
  });
});

describe("the roadmap of the API", () => {
  test("keeps the order the team dragged requests in, stage by stage", async () => {
    const { add, next, review, roadmap } = await setup();
    const planned = { organizationStatusId: next, status: "planned" as const };
    await add({ ...planned, roadmapOrder: 2, title: "Second" });
    await add({ ...planned, title: "Never dragged" });
    await add({ ...planned, title: "Never dragged either" });
    await add({ ...planned, roadmapOrder: 1, title: "First" });
    await add({ ...planned, isApproved: false, title: "Held" });
    await add({ ...planned, isMerged: true, title: "Merged" });
    await add({ organizationStatusId: review, title: "Review" });
    await add({ title: "Without a stage" });

    expect(await roadmap()).toEqual([
      { name: "In review", titles: ["Review"] },
      {
        name: "Next up",
        titles: ["Never dragged", "Never dragged either", "First", "Second"],
      },
    ]);
  });

  test("reads a share of each stage of a very large workspace", async () => {
    const { add, addMany, next, roadmap } = await setup({
      maxDocumentsRead: 3100,
    });
    await addMany(MORE_THAN_READ, { organizationStatusId: next });
    await add({
      organizationStatusId: next,
      roadmapOrder: -1,
      title: "Newest",
    });

    const lane = (await roadmap())?.[1];
    expect(lane?.titles).toHaveLength(1500);
    expect(lane?.titles[0]).toBe("Newest");
  });
});
