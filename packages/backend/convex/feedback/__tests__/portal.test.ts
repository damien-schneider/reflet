/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import {
  ADA,
  HIDDEN,
  LINK_USER,
  MEMBER,
  setupPortal,
  titles,
} from "./portal.fixtures";

const DAY_MS = 86_400_000;

describe("portal.listIdeas", () => {
  test("shows published ideas only, to visitors and members alike", async () => {
    const { add, as, organizationId, t } = await setupPortal();
    await add("Public idea");
    for (const [title, fields] of HIDDEN) {
      await add(title, fields);
    }
    for (const client of [t, as(MEMBER)]) {
      const list = await client.query(api.feedback.portal.listIdeas, {
        organizationId,
      });
      expect(titles(list)).toEqual(["Public idea"]);
      expect(list).toMatchObject({
        hasMore: false,
        isTotalExact: true,
        total: 1,
      });
    }
  });

  test("a private portal is for members", async () => {
    const { add, as, organizationId, t } = await setupPortal({
      isPublic: false,
    });
    await add("Private idea");
    const args = { organizationId };
    expect(
      titles(await as(MEMBER).query(api.feedback.portal.listIdeas, args))
    ).toEqual(["Private idea"]);
    for (const client of [t, as(ADA)]) {
      expect(await client.query(api.feedback.portal.listIdeas, args)).toEqual({
        hasMore: false,
        isTotalExact: true,
        items: [],
        total: 0,
      });
    }
  });

  test("says who wrote it, and never an email", async () => {
    const { add, organizationId, t } = await setupPortal();
    const externalUserId = await t.run((ctx) =>
      ctx.db.insert("externalUsers", {
        createdAt: Date.now(),
        email: "mia@customer.test",
        externalId: "7",
        lastSeenAt: Date.now(),
        name: "Mia",
        organizationId,
        verified: true,
      })
    );
    await add("team", { authorId: MEMBER._id, voteCount: 5 });
    await add("account", { authorId: ADA._id, voteCount: 4 });
    await add("widget", { externalUserId, voteCount: 3 });
    await add("email as name", { authorId: LINK_USER._id, voteCount: 2 });
    await add("visitor", { authorId: "anonymous:joe@mail.test", voteCount: 1 });

    const list = await t.query(api.feedback.portal.listIdeas, {
      organizationId,
    });
    expect(list.items.map((idea) => [idea.title, idea.author])).toEqual([
      ["team", { image: MEMBER.image, isTeam: true, name: "Leo" }],
      ["account", { image: null, isTeam: false, name: "Ada" }],
      ["widget", { image: null, isTeam: false, name: "Mia" }],
      ["email as name", { image: null, isTeam: false, name: null }],
      ["visitor", { image: null, isTeam: false, name: null }],
    ]);
    expect(JSON.stringify(list)).not.toContain("@");
  });

  test("carries the stage, a clipped excerpt, public tags and my vote", async () => {
    const { add, addStage, as, organizationId, t } = await setupPortal();
    const stageId = await addStage("Building", "in_progress");
    const feedbackId = await add("Dark mode", {
      commentCount: 2,
      description: `**Please.** ${"My eyes hurt. ".repeat(100)}`,
      organizationStatusId: stageId,
      status: "in_progress",
      voteCount: 3,
    });
    await t.run(async (ctx) => {
      for (const isPublic of [true, false]) {
        const tagId = await ctx.db.insert("tags", {
          color: "blue",
          createdAt: Date.now(),
          name: isPublic ? "Design" : "Churn risk",
          organizationId,
          settings: { isPublic },
          slug: isPublic ? "design" : "churn-risk",
        });
        await ctx.db.insert("feedbackTags", { feedbackId, tagId });
      }
      await ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId,
        userId: ADA._id,
        voteType: "downvote",
      });
    });
    const read = async (client: Pick<typeof t, "query">) => {
      const list = await client.query(api.feedback.portal.listIdeas, {
        organizationId,
      });
      return list.items[0];
    };
    const idea = await read(as(ADA));
    expect(idea).toMatchObject({
      commentCount: 2,
      hasVoted: true,
      semanticStatus: "in_progress",
      shippedAt: null,
      stage: { _id: stageId, name: "Building" },
      voteCount: 3,
      voteType: "downvote",
    });
    expect(idea?.tags.map((tag) => tag.name)).toEqual(["Design"]);
    expect(idea?.excerpt.startsWith("Please. My eyes hurt.")).toBe(true);
    expect(idea?.excerpt.length).toBeLessThanOrEqual(203);
    expect(await read(t)).toMatchObject({ hasVoted: false, voteType: null });
  });

  test("sorts by votes, by date and by what's moving, pinned first", async () => {
    const { add, organizationId, t } = await setupPortal();
    const now = Date.now();
    await add("old favorite", {
      createdAt: now - 200 * DAY_MS,
      voteCount: 40,
    });
    await add("rising", { createdAt: now - 3 * DAY_MS, voteCount: 12 });
    await add("fresh", { createdAt: now, voteCount: 0 });
    await add("pinned", {
      createdAt: now - 300 * DAY_MS,
      isPinned: true,
      voteCount: 1,
    });
    const sorted = async (sort?: "new" | "top" | "trending") =>
      titles(
        await t.query(api.feedback.portal.listIdeas, { organizationId, sort })
      );
    const byVotes = ["pinned", "old favorite", "rising", "fresh"];
    expect(await sorted()).toEqual(byVotes);
    expect(await sorted("top")).toEqual(byVotes);
    expect(await sorted("new")).toEqual([
      "pinned",
      "fresh",
      "rising",
      "old favorite",
    ]);
    expect(await sorted("trending")).toEqual([
      "pinned",
      "rising",
      "old favorite",
      "fresh",
    ]);
  });

  test("shows more with a larger limit and keeps the total", async () => {
    const { add, organizationId, t } = await setupPortal();
    for (let i = 0; i < 25; i++) {
      await add(`Idea ${i}`);
    }
    const first = await t.query(api.feedback.portal.listIdeas, {
      organizationId,
    });
    expect(first).toMatchObject({ hasMore: true, total: 25 });
    expect(first.items).toHaveLength(20);
    const all = await t.query(api.feedback.portal.listIdeas, {
      limit: 40,
      organizationId,
    });
    expect(all).toMatchObject({ hasMore: false, total: 25 });
    expect(all.items).toHaveLength(25);
  });

  test("filters by words, stage and public tag", async () => {
    const { add, addStage, organizationId, t } = await setupPortal();
    const planned = await addStage("Planned", "planned");
    const csv = await add("Export to CSV", { organizationStatusId: planned });
    await add("Export to PDF", { description: "For the csv haters" });
    await add("Dark mode", { organizationStatusId: planned });
    const [publicTag, privateTag] = await t.run((ctx) =>
      Promise.all(
        [true, false].map(async (isPublic) => {
          const tagId = await ctx.db.insert("tags", {
            color: "blue",
            createdAt: Date.now(),
            name: "Tag",
            organizationId,
            settings: { isPublic },
            slug: `tag-${isPublic}`,
          });
          await ctx.db.insert("feedbackTags", { feedbackId: csv, tagId });
          return tagId;
        })
      )
    );
    const find = async (filters: {
      search?: string;
      statusIds?: Id<"organizationStatuses">[];
      tagIds?: (Id<"tags"> | undefined)[];
    }) =>
      titles(
        await t.query(api.feedback.portal.listIdeas, {
          ...filters,
          organizationId,
          tagIds: filters.tagIds?.filter((id) => id !== undefined),
        })
      ).sort();
    expect(await find({ search: "CSV exp" })).toEqual([
      "Export to CSV",
      "Export to PDF",
    ]);
    expect(await find({ statusIds: [planned] })).toEqual([
      "Dark mode",
      "Export to CSV",
    ]);
    expect(await find({ tagIds: [publicTag] })).toEqual(["Export to CSV"]);
    expect(await find({ tagIds: [privateTag] })).toEqual([]);
    expect(await find({ search: "export", statusIds: [planned] })).toEqual([
      "Export to CSV",
    ]);
  });

  test("another organization's ids find nothing", async () => {
    const { add, addStage, t } = await setupPortal();
    const stageId = await addStage("Planned", "planned");
    await add("Ours", { organizationStatusId: stageId });
    const otherId = await t.run((ctx) =>
      seedOrganization(ctx, { slug: "other" })
    );
    const list = await t.query(api.feedback.portal.listIdeas, {
      organizationId: otherId,
      statusIds: [stageId],
    });
    expect(list.total).toBe(0);
  });
});

describe("portal.similarIdeas", () => {
  test("finds published ideas past the hidden ones, five at most", async () => {
    const { add, organizationId, t } = await setupPortal();
    for (let i = 0; i < 6; i++) {
      await add(`Export hidden ${i}`, { isApproved: false });
    }
    for (let i = 0; i < 6; i++) {
      await add(`Export public ${i}`);
    }
    await add("Dark mode");
    const similar = await t.query(api.feedback.portal.similarIdeas, {
      organizationId,
      title: "Export",
    });
    expect(similar).toHaveLength(5);
    expect(similar.every((idea) => idea.title.includes("public"))).toBe(true);
  });

  test("leaves out ideas that only share a small word", async () => {
    const { add, organizationId, t } = await setupPortal();
    await add("Export the roadmap to CSV");
    await add("Match the system theme");
    const similar = await t.query(api.feedback.portal.similarIdeas, {
      organizationId,
      title: "export the board",
    });
    expect(similar.map((idea) => idea.title)).toEqual([
      "Export the roadmap to CSV",
    ]);
  });

  test("goes by short names such as PDF, and never by filler alone", async () => {
    const { add, organizationId, t } = await setupPortal();
    await add("PDF invoices");
    await add("Make it more compact");
    const find = async (title: string) =>
      (
        await t.query(api.feedback.portal.similarIdeas, {
          organizationId,
          title,
        })
      ).map((idea) => idea.title);
    expect(await find("please send me a PDF")).toEqual(["PDF invoices"]);
    expect(await find("can you make it")).toEqual([]);
  });

  test("needs three characters and a public portal", async () => {
    const { add, as, organizationId, t } = await setupPortal();
    await add("Export");
    const find = (title: string, client: Pick<typeof t, "query"> = t) =>
      client.query(api.feedback.portal.similarIdeas, { organizationId, title });
    expect(await find(" e  x ")).toEqual([]);
    expect(await find("exp")).toHaveLength(1);
    await t.run((ctx) => ctx.db.patch(organizationId, { isPublic: false }));
    expect(await find("export")).toEqual([]);
    expect(await find("export", as(MEMBER))).toEqual([]);
  });
});

describe("portal.listMyHeldIdeas", () => {
  test("is what I sent and nobody reviewed yet", async () => {
    const { add, as, organizationId, t } = await setupPortal();
    const mine = { authorId: ADA._id, isApproved: false };
    await add("Mine", mine);
    await add("Published", { authorId: ADA._id });
    await add("Turned down", { ...mine, publicationRejectedAt: 1 });
    await add("Deleted", { ...mine, deletedAt: 1 });
    await add("Theirs", { authorId: LINK_USER._id, isApproved: false });
    const read = (client: Pick<typeof t, "query">) =>
      client.query(api.feedback.portal.listMyHeldIdeas, { organizationId });
    expect((await read(as(ADA))).map((idea) => idea.title)).toEqual(["Mine"]);
    expect(await read(as(MEMBER))).toEqual([]);
    expect(await read(t)).toEqual([]);
  });

  test("stays with the organization it was sent to", async () => {
    const { add, as, t } = await setupPortal();
    await add("Mine", { authorId: ADA._id, isApproved: false });
    const otherId = await t.run((ctx) =>
      seedOrganization(ctx, { slug: "other" })
    );
    expect(
      await as(ADA).query(api.feedback.portal.listMyHeldIdeas, {
        organizationId: otherId,
      })
    ).toEqual([]);
  });
});
