/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "../workspace.fixtures";
import {
  seedMilestone,
  seedPair,
  seedStage,
  seedTag,
} from "./linked_records.fixtures";

const setup = async () => {
  const workspace = await setupWorkspace();
  const { organizationId, t } = workspace;
  const request = (overrides: Partial<Doc<"feedback">> = {}) =>
    t.run((ctx) => seedFeedback(ctx, organizationId, overrides));
  return { ...workspace, request };
};

type Workspace = Awaited<ReturnType<typeof setup>>;

const listFor = (
  viewer: Workspace["member"] | Workspace["t"],
  { organizationId }: Workspace,
  filter: object = {}
) =>
  viewer.query(api.feedback.list.listByOrganization, {
    organizationId,
    ...filter,
  });

describe("who asked, on a row", () => {
  test("members see the person, the company and how sure they can be", async () => {
    const workspace = await setup();
    const { member, organizationId, request, t } = workspace;
    const signed = await seedExternalUser(t, organizationId, {
      avatar: "https://cdn.acme.test/ann.png",
      email: "ann@customer.test",
      metadata: { company: "Northwind" },
      name: "Ann",
      verified: true,
    });
    await request({ externalUserId: signed, source: "api", title: "Signed" });
    await request({ authorId: CUSTOMER._id, title: "Portal" });
    await request({ authorId: MEMBER._id, title: "Team" });
    await request({ authorId: "anonymous:v@visitor.test", title: "Visitor" });
    await request({ source: "api", title: "Script" });
    await request({
      context: { sdkVersion: "0.4.1" },
      source: "api",
      title: "Widget",
    });

    const rows = await listFor(member, workspace);
    const byTitle = new Map(rows.map((row) => [row.title, row]));

    expect(byTitle.get("Signed")).toMatchObject({
      askedFrom: "api",
      author: {
        company: "Northwind",
        email: "ann@customer.test",
        kind: "customer",
        name: "Ann",
        trust: "verified",
      },
    });
    expect(byTitle.get("Portal")).toMatchObject({
      askedFrom: "portal",
      author: { kind: "customer", name: CUSTOMER.name, trust: "portal" },
    });
    expect(byTitle.get("Team")).toMatchObject({
      askedFrom: "team",
      author: { kind: "team", name: MEMBER.name, trust: null },
    });
    expect(byTitle.get("Visitor")).toMatchObject({
      author: { email: "v@visitor.test", kind: "visitor", name: null },
    });
    expect(byTitle.get("Script")).toMatchObject({
      askedFrom: "api",
      author: { kind: "cli", name: null },
    });
    expect(byTitle.get("Widget")).toMatchObject({
      askedFrom: "widget",
      author: { kind: "visitor", name: null },
    });
  });

  test("everybody else gets names without emails, companies or trust", async () => {
    const workspace = await setup();
    const { customer, organizationId, request, t } = workspace;
    const externalUserId = await seedExternalUser(t, organizationId, {
      email: "ann@customer.test",
      metadata: { company: "Northwind" },
      name: "Ann",
      verified: true,
    });
    await request({ externalUserId, source: "api" });
    await request({ authorId: "anonymous:v@visitor.test" });
    await request({ assigneeId: ADMIN._id, authorId: MEMBER._id });

    for (const viewer of [t, customer]) {
      const rows = await listFor(viewer, workspace);
      expect(rows).toHaveLength(3);
      expect(JSON.stringify(rows)).not.toContain("@");
      expect(JSON.stringify(rows)).not.toContain("Northwind");
      for (const row of rows) {
        expect(row).toMatchObject({
          askedFrom: null,
          assignee: null,
          isWaiting: false,
          similarTo: null,
        });
        expect(row.author.trust).toBeNull();
      }
    }
  });
});

describe("what a row says about the request", () => {
  test("stage, milestones, assignee, tags and quote", async () => {
    const workspace = await setup();
    const { member, organizationId, request, t } = workspace;
    const feedbackId = await t.run(async (ctx) => {
      const organizationStatusId = await seedStage(ctx, organizationId);
      return await seedFeedback(ctx, organizationId, {
        assigneeId: ADMIN._id,
        description: "My **evenings** are\n\n- too bright",
        organizationStatusId,
        status: "planned",
      });
    });
    const other = await request();
    await t.run(async (ctx) => {
      const tagId = await seedTag(ctx, organizationId);
      await ctx.db.insert("feedbackTags", {
        appliedByAi: true,
        feedbackId,
        tagId,
      });
      await seedMilestone(ctx, organizationId, { holds: [feedbackId] });
      await seedMilestone(ctx, organizationId, {
        holds: [feedbackId, other],
        name: "Secret",
        isPublic: false,
        order: 1,
      });
      await seedMilestone(ctx, organizationId, {
        holds: [feedbackId],
        name: "Old",
        status: "archived",
      });
    });

    const row = (await listFor(member, workspace)).find(
      (item) => item._id === feedbackId
    );
    expect(row).toMatchObject({
      assignee: { id: ADMIN._id, image: ADMIN.image, name: ADMIN.name },
      excerpt: "My evenings are too bright",
      milestones: [{ name: "January" }, { name: "Secret" }],
      organizationStatus: { name: "Up next", semanticStatus: "planned" },
      tags: [{ appliedByAi: true, name: "Portal" }],
    });

    const visible = await listFor(t, workspace);
    expect(visible.flatMap((item) => item.milestones)).toMatchObject([
      { name: "January" },
    ]);
  });

  test("waits until a teammate answers in public", async () => {
    const workspace = await setup();
    const { admin, customer, member, organizationId } = workspace;
    const feedbackId = await customer.mutation(api.feedback.mutations.create, {
      description: "Please",
      organizationId,
      title: "Dark mode",
    });
    const isWaiting = async () =>
      (await listFor(member, workspace))[0]?.isWaiting;

    expect(await isWaiting()).toBe(true);
    await admin.mutation(api.feedback.comments.create, {
      body: "Should we?",
      feedbackId,
      isInternal: true,
    });
    expect(await isWaiting()).toBe(true);
    await admin.mutation(api.feedback.comments.create, {
      body: "On it",
      feedbackId,
    });
    expect(await isWaiting()).toBe(false);
  });

  test("flags the request that would be merged, and only that one", async () => {
    const workspace = await setup();
    const { member, request, t } = workspace;
    const small = await request({ title: "Night mode", voteCount: 1 });
    const loud = await request({ title: "Dark mode", voteCount: 12 });
    const smallDoc = await requestDoc(t, small);
    const pairId = await t.run((ctx) => seedPair(ctx, smallDoc, loud));

    const rows = await listFor(member, workspace);
    expect(rows.map((row) => [row.title, row.similarTo])).toEqual([
      ["Dark mode", null],
      [
        "Night mode",
        { feedbackId: loud, pairId, title: "Dark mode", voteCount: 12 },
      ],
    ]);
  });

  test("leaves the heavy parts of a widget report to the detail page", async () => {
    const workspace = await setup();
    const { member, request } = workspace;
    await request({
      context: {
        consoleEvents: [{ level: "error", message: "boom", timestamp: 1 }],
        url: "https://app.acme.test/billing",
      },
    });
    const [row] = await listFor(member, workspace);
    expect(row?.context).toEqual({ url: "https://app.acme.test/billing" });
  });
});

describe("votes on a row", () => {
  test("come from the counters, with the viewer's own vote", async () => {
    const workspace = await setup();
    const { admin, customer, member, organizationId, t } = workspace;
    const feedbackId = await customer.mutation(api.feedback.mutations.create, {
      description: "Please",
      organizationId,
      title: "Dark mode",
    });
    await t.run((ctx) => ctx.db.patch(feedbackId, { isApproved: true }));
    await admin.mutation(api.feedback.votes.toggle, {
      feedbackId,
      voteType: "downvote",
    });

    expect((await listFor(customer, workspace))[0]).toMatchObject({
      downvoteCount: 1,
      hasVoted: true,
      upvoteCount: 1,
      userVoteType: "upvote",
    });
    expect((await listFor(admin, workspace))[0]).toMatchObject({
      userVoteType: "downvote",
    });
    expect((await listFor(member, workspace))[0]).toMatchObject({
      hasVoted: false,
      userVoteType: null,
    });
  });

  test("are right for requests stored before the counters", async () => {
    const workspace = await setup();
    const { member, request, t } = workspace;
    const feedbackId = await request({ voteCount: 1 });
    await t.run(async (ctx) => {
      for (const [index, voteType] of (
        ["upvote", "upvote", "downvote"] as const
      ).entries()) {
        await ctx.db.insert("feedbackVotes", {
          createdAt: 1,
          feedbackId,
          userId: `u${index}`,
          voteType,
        });
      }
    });
    expect((await listFor(member, workspace))[0]).toMatchObject({
      downvoteCount: 1,
      upvoteCount: 2,
      voteCount: 1,
    });
  });
});

describe("choosing rows", () => {
  test("filters, sorts and keeps pinned requests first", async () => {
    const workspace = await setup();
    const { member, organizationId, request, t } = workspace;
    const pinned = await request({
      createdAt: 1,
      isPinned: true,
      title: "Pin",
    });
    const loud = await request({ createdAt: 2, title: "Loud", voteCount: 9 });
    const talked = await request({
      commentCount: 5,
      createdAt: 3,
      title: "Talked",
    });
    const shipped = await request({
      createdAt: 4,
      status: "completed",
      title: "Shipped",
    });
    await request({ deletedAt: 5, title: "Gone" });
    await request({ isMerged: true, title: "Merged" });
    const tagId = await t.run(async (ctx) => {
      const id = await seedTag(ctx, organizationId);
      await ctx.db.insert("feedbackTags", { feedbackId: loud, tagId: id });
      return id;
    });
    const ids = async (filter: object) =>
      (await listFor(member, workspace, filter)).map((row) => row._id);

    expect(await ids({ sortBy: "newest" })).toEqual([
      pinned,
      shipped,
      talked,
      loud,
    ]);
    expect(await ids({ sortBy: "oldest" })).toEqual([
      pinned,
      loud,
      talked,
      shipped,
    ]);
    expect(await ids({ limit: 2, sortBy: "comments" })).toEqual([
      pinned,
      talked,
    ]);
    expect(await ids({ hideCompleted: true, sortBy: "votes" })).toEqual([
      pinned,
      loud,
      talked,
    ]);
    expect(await ids({ tagIds: [tagId] })).toEqual([loud]);
    expect(await ids({ search: "TALK" })).toEqual([talked]);
  });

  test("a private workspace shows nothing to outsiders", async () => {
    const workspace = await setup();
    const { organizationId, outsider, request, t } = workspace;
    await request();
    await t.run((ctx) => ctx.db.patch(organizationId, { isPublic: false }));
    expect(await listFor(outsider, workspace)).toEqual([]);
    expect(await listFor(t, workspace)).toEqual([]);
  });
});
