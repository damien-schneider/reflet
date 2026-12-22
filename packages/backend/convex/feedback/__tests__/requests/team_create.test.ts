/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import {
  applyRecordedTriage,
  scheduledFunctionNames,
} from "../../../test.fixtures";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  requestDoc,
  seedExternalUser,
  setupWorkspace,
} from "../workspace.fixtures";
import { seedStage, seedTag } from "./linked_records.fixtures";

const MEMBERS_ONLY = "Only members can decide this about a request";

const setup = async (overrides: Partial<Doc<"organizations">> = {}) => {
  const workspace = await setupWorkspace(overrides);
  const { organizationId, t } = workspace;
  const draft = {
    description: "Asked for it on a call",
    organizationId,
    title: "Dark mode",
  };
  const votesFor = (feedbackId: Id<"feedback">) =>
    t.run((ctx) =>
      ctx.db
        .query("feedbackVotes")
        .withIndex("by_feedback", (q) => q.eq("feedbackId", feedbackId))
        .collect()
    );
  const customers = () =>
    t.run((ctx) => ctx.db.query("externalUsers").collect());
  return { ...workspace, customers, draft, votesFor };
};

describe("a request by a teammate", () => {
  test("is public at once and triage never takes it back", async () => {
    const { draft, member, t, votesFor } = await setup({
      feedbackSettings: { requireApproval: true },
    });
    const feedbackId = await member.mutation(
      api.feedback.mutations.create,
      draft
    );
    expect(await requestDoc(t, feedbackId)).toMatchObject({
      authorId: MEMBER._id,
      isApproved: true,
      publicationReviewedBy: MEMBER._id,
      source: "web",
      upvoteCount: 1,
      voteCount: 1,
    });
    expect(await votesFor(feedbackId)).toMatchObject([{ userId: MEMBER._id }]);

    await applyRecordedTriage(t, { feedbackId, junk: 0.99 });
    expect((await requestDoc(t, feedbackId)).isApproved).toBe(true);
  });

  test("tells the other admins right away, without waiting for triage", async () => {
    const { admin, draft, member, t } = await setup();
    const alerted = () =>
      t.run(async (ctx) =>
        (await ctx.db.query("notifications").collect()).map(
          (notification) => notification.userId
        )
      );
    await admin.mutation(api.feedback.mutations.create, {
      ...draft,
      onBehalfOf: { email: "ann@customer.test" },
    });
    expect(await alerted()).toEqual([]);
    await member.mutation(api.feedback.mutations.create, draft);
    expect(await alerted()).toEqual([ADMIN._id]);
    const names = await t.run((ctx) => scheduledFunctionNames(ctx));
    expect(names.filter((name) => name.includes("settleAtDeadline"))).toEqual(
      []
    );
  });

  test("can start in a stage, with tags, an assignee and for the team only", async () => {
    const { admin, draft, organizationId, t } = await setup();
    const { organizationStatusId, tagIds } = await t.run(async (ctx) => ({
      organizationStatusId: await seedStage(ctx, organizationId),
      tagIds: [
        await seedTag(ctx, organizationId),
        await seedTag(ctx, organizationId, { name: "Theme", slug: "theme" }),
      ],
    }));
    const feedbackId = await admin.mutation(api.feedback.mutations.create, {
      ...draft,
      assigneeId: MEMBER._id,
      isInternal: true,
      organizationStatusId,
      tagIds,
    });

    expect(await requestDoc(t, feedbackId)).toMatchObject({
      assigneeId: MEMBER._id,
      isApproved: false,
      isInternal: true,
      organizationStatusId,
      status: "planned",
    });
    const links = await t.run((ctx) => ctx.db.query("feedbackTags").collect());
    expect(links.map((link) => link.tagId)).toEqual(tagIds);
    expect(
      await t.query(api.feedback.queries.get, { id: feedbackId })
    ).toBeNull();
  });

  test("can still be held for review", async () => {
    const { admin, draft, t } = await setup();
    const feedbackId = await admin.mutation(api.feedback.mutations.create, {
      ...draft,
      needsReview: true,
    });
    const feedback = await requestDoc(t, feedbackId);
    expect(feedback.isApproved).toBe(false);
    expect(feedback.publicationReviewedAt).toBeUndefined();
  });
});

describe("a request written down for a customer", () => {
  test("belongs to the customer: they asked, vote and follow", async () => {
    const { draft, member, organizationId, t, votesFor } = await setup();
    const externalUserId = await seedExternalUser(t, organizationId, {
      email: "ann@customer.test",
      name: "Ann",
      verified: true,
    });
    const feedbackId = await member.mutation(api.feedback.mutations.create, {
      ...draft,
      onBehalfOf: { externalUserId },
    });

    const feedback = await requestDoc(t, feedbackId);
    expect(feedback).toMatchObject({
      addedBy: MEMBER._id,
      externalUserId,
      upvoteCount: 1,
      voteCount: 1,
    });
    expect(feedback.authorId).toBeUndefined();
    const votes = await votesFor(feedbackId);
    expect(votes).toHaveLength(1);
    expect(votes[0]).toMatchObject({ externalUserId });
    expect(votes[0]).not.toHaveProperty("userId");
    const follows = await t.run((ctx) =>
      ctx.db.query("feedbackSubscriptions").collect()
    );
    expect(follows).toMatchObject([{ externalUserId, feedbackId }]);
    expect(
      await member.query(api.feedback.queries.get, { id: feedbackId })
    ).toMatchObject({
      addedBy: { id: MEMBER._id, name: MEMBER.name },
      askedFrom: "team",
      author: { kind: "customer", name: "Ann" },
      hasVoted: false,
    });
  });

  test("an email finds the known customer or adds one", async () => {
    const { customers, draft, member } = await setup();
    const create = (person: { email: string; name?: string }) =>
      member.mutation(api.feedback.mutations.create, {
        ...draft,
        onBehalfOf: person,
      });
    await create({ email: " Ann@Customer.test ", name: "Ann" });
    await create({ email: "ann@customer.test", name: "Somebody" });
    expect(await customers()).toMatchObject([
      { email: "ann@customer.test", name: "Ann", verified: false },
    ]);
    await expect(create({ email: "not an address" })).rejects.toThrow(
      "Enter a valid email address"
    );
  });

  test("never one of another workspace", async () => {
    const { draft, member, otherOrganizationId, t } = await setup();
    const externalUserId = await seedExternalUser(t, otherOrganizationId);
    await expect(
      member.mutation(api.feedback.mutations.create, {
        ...draft,
        onBehalfOf: { externalUserId },
      })
    ).rejects.toThrow("Customer not found");
  });
});

describe("who may decide what", () => {
  test("customers keep going through review and cannot decide anything", async () => {
    const { customer, draft, organizationId, t } = await setup();
    const feedbackId = await customer.mutation(
      api.feedback.mutations.create,
      draft
    );
    expect(await requestDoc(t, feedbackId)).toMatchObject({
      authorId: CUSTOMER._id,
      isApproved: false,
      newFeedbackAlertPending: true,
      upvoteCount: 1,
    });

    const organizationStatusId = await t.run((ctx) =>
      seedStage(ctx, organizationId)
    );
    for (const choice of [
      { isInternal: true },
      { onBehalfOf: { email: "ann@customer.test" } },
      { organizationStatusId },
      { tagIds: [] },
    ]) {
      await expect(
        customer.mutation(api.feedback.mutations.create, {
          ...draft,
          ...choice,
        })
      ).rejects.toThrow(MEMBERS_ONLY);
    }
  });

  test("only admins assign, and only to somebody of the team", async () => {
    const { admin, draft, member } = await setup();
    await expect(
      member.mutation(api.feedback.mutations.create, {
        ...draft,
        assigneeId: MEMBER._id,
      })
    ).rejects.toThrow("Only admins can assign feedback");
    await expect(
      admin.mutation(api.feedback.mutations.create, {
        ...draft,
        assigneeId: CUSTOMER._id,
      })
    ).rejects.toThrow("Assignee must be a member of this organization");
  });

  test("stages and tags of another workspace are refused", async () => {
    const { draft, member, otherOrganizationId, t } = await setup();
    const { stage, tag } = await t.run(async (ctx) => ({
      stage: await seedStage(ctx, otherOrganizationId),
      tag: await seedTag(ctx, otherOrganizationId),
    }));
    await expect(
      member.mutation(api.feedback.mutations.create, {
        ...draft,
        organizationStatusId: stage,
      })
    ).rejects.toThrow("Invalid status for this organization");
    await expect(
      member.mutation(api.feedback.mutations.create, {
        ...draft,
        tagIds: [tag],
      })
    ).rejects.toThrow("Tag does not belong to this organization");
  });

  test("nobody posts to a private workspace of others", async () => {
    const { draft, otherOrganizationId, customer } = await setup();
    await expect(
      customer.mutation(api.feedback.mutations.create, {
        ...draft,
        organizationId: otherOrganizationId,
      })
    ).rejects.toThrow("You don't have access to submit feedback");
  });
});
