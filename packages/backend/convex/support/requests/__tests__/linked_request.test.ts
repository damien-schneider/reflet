/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Doc, Id } from "../../../_generated/dataModel";
import { seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  CUSTOMER,
  GUEST_CREDENTIAL,
  MEMBER,
  OUTSIDER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../__tests__/team.fixtures";

stubSupportResendKeyForFile();

type Team = Awaited<ReturnType<typeof setupSupportTeam>>;

const seedRequest = (team: Team, overrides: Partial<Doc<"feedback">> = {}) =>
  team.t.run((ctx) =>
    seedFeedback(ctx, team.organizationId, {
      title: "Export to CSV",
      voteCount: 12,
      ...overrides,
    })
  );

const linkAs = (
  team: Team,
  user: { _id: string },
  ids: {
    conversationId: Id<"supportConversations">;
    feedbackId: Id<"feedback">;
  }
) => team.as(user).mutation(api.support.requests.mutations.link, ids);

const requestSeenBy = async (
  team: Team,
  user: { _id: string },
  id: Id<"supportConversations">
) =>
  (await team.as(user).query(api.support.conversations.get, { id }))
    ?.linkedRequest;

describe("linked request", () => {
  test("shows a public request to the team and the customer, with their own vote", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    const feedbackId = await seedRequest(team);
    await team.t.run((ctx) =>
      ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId,
        userId: CUSTOMER._id,
        voteType: "upvote",
      })
    );
    await linkAs(team, ADMIN, { conversationId, feedbackId });

    expect(await requestSeenBy(team, CUSTOMER, conversationId)).toEqual({
      hasVoted: true,
      id: feedbackId,
      isPublic: true,
      stage: null,
      status: "open",
      title: "Export to CSV",
      voteCount: 12,
    });
    expect(await requestSeenBy(team, ADMIN, conversationId)).toMatchObject({
      hasVoted: false,
      id: feedbackId,
    });

    await team
      .as(ADMIN)
      .mutation(api.support.requests.mutations.unlink, { conversationId });
    expect(await requestSeenBy(team, ADMIN, conversationId)).toBeUndefined();
  });

  test.each([
    ["is waiting for review", { isApproved: false }],
    ["is internal", { isInternal: true }],
  ])("stays with the team while it %s", async (_reason, overrides) => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const feedbackId = await seedRequest(team, overrides);
    await linkAs(team, ADMIN, { conversationId, feedbackId });

    expect(await requestSeenBy(team, ADMIN, conversationId)).toMatchObject({
      isPublic: false,
    });
    const guestView = await team.t.query(api.support.conversations.get, {
      credential: GUEST_CREDENTIAL,
      id: conversationId,
    });
    expect(guestView).toMatchObject({ isAdmin: false });
    expect(guestView?.linkedRequest).toBeUndefined();
  });

  test("stays with the team when the whole workspace is private", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    const feedbackId = await seedRequest(team);
    await linkAs(team, ADMIN, { conversationId, feedbackId });
    await team.t.run((ctx) =>
      ctx.db.patch(team.organizationId, { isPublic: false })
    );

    expect(await requestSeenBy(team, CUSTOMER, conversationId)).toBeUndefined();
    expect(await requestSeenBy(team, ADMIN, conversationId)).toBeDefined();
  });

  test("follows a merge and disappears with a deleted request", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    const survivor = await seedRequest(team, { title: "Exports" });
    const merged = await seedRequest(team);
    await linkAs(team, ADMIN, { conversationId, feedbackId: merged });
    await team.t.run((ctx) =>
      ctx.db.patch(merged, { isMerged: true, mergedIntoId: survivor })
    );
    expect(await requestSeenBy(team, CUSTOMER, conversationId)).toMatchObject({
      id: survivor,
      title: "Exports",
    });

    await team.t.run((ctx) =>
      ctx.db.patch(survivor, { deletedAt: Date.now() })
    );
    expect(await requestSeenBy(team, ADMIN, conversationId)).toBeUndefined();
  });

  test("refuses another workspace’s request and anyone but an admin", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    const feedbackId = await seedRequest(team);
    const foreign = await team.t.run(async (ctx) => {
      const other = await ctx.db
        .query("organizations")
        .withIndex("by_slug", (q) => q.eq("slug", "other"))
        .unique();
      if (!other) {
        throw new Error("Other workspace was not seeded");
      }
      return await seedFeedback(ctx, other._id);
    });

    await expect(
      linkAs(team, ADMIN, { conversationId, feedbackId: foreign })
    ).rejects.toThrow("no longer exists");
    for (const user of [MEMBER, OUTSIDER, CUSTOMER]) {
      await expect(
        linkAs(team, user, { conversationId, feedbackId })
      ).rejects.toThrow();
      await expect(
        team
          .as(user)
          .mutation(api.support.requests.mutations.unlink, { conversationId })
      ).rejects.toThrow();
      await expect(
        team
          .as(user)
          .mutation(api.support.requests.mutations.createFromConversation, {
            conversationId,
            description: "",
            title: "Nope",
          })
      ).rejects.toThrow();
    }
  });
});

describe("creating a request from a conversation", () => {
  test("files it under the teammate, in review, and links it without showing the customer", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();

    const feedbackId = await team
      .as(ADMIN)
      .mutation(api.support.requests.mutations.createFromConversation, {
        conversationId,
        description: "Asked for by a customer",
        title: " Export to CSV ",
      });

    const feedback = await team.t.run((ctx) => ctx.db.get(feedbackId));
    expect(feedback).toMatchObject({
      authorId: ADMIN._id,
      isApproved: false,
      organizationId: team.organizationId,
      title: "Export to CSV",
    });
    expect(await requestSeenBy(team, ADMIN, conversationId)).toMatchObject({
      id: feedbackId,
      isPublic: false,
    });
    expect(await requestSeenBy(team, CUSTOMER, conversationId)).toBeUndefined();
  });

  test("needs a title", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    await expect(
      team
        .as(ADMIN)
        .mutation(api.support.requests.mutations.createFromConversation, {
          conversationId,
          description: "",
          title: "  ",
        })
    ).rejects.toThrow("Add a title.");
  });
});
