/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  OUTSIDER,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";
import { CUSTOMER_REF, setupPeople } from "./profile.fixtures";

stubSupportResendKeyForFile();

test("members see people and emails, but nothing of the inbox", async () => {
  const people = await setupPeople();
  const conversationId = await people.openCustomerConversation();
  expect(await people.profileFor({ conversationId }, MEMBER)).toBeNull();
  expect(await people.profileFor(CUSTOMER_REF, MEMBER)).toBeNull();

  await people.seedRequest({ authorId: CUSTOMER._id });
  expect(await people.profileFor(CUSTOMER_REF, MEMBER)).toMatchObject({
    conversations: null,
    email: CUSTOMER.email,
    reach: { replies: null },
    seen: null,
  });
});

test("outsiders and the customers themselves get nothing", async () => {
  const people = await setupPeople();
  const externalUserId = await people.seedAppUser();
  const feedbackId = await people.seedRequest({ externalUserId });
  for (const viewer of [OUTSIDER, CUSTOMER]) {
    expect(await people.profileFor({ externalUserId }, viewer)).toBeNull();
    expect(await people.profileFor({ feedbackId }, viewer)).toBeNull();
  }
  expect(
    await people.t.query(api.people.profile.get, {
      organizationId: people.organizationId,
      person: { externalUserId },
    })
  ).toBeNull();
});

test("references from another workspace lead nowhere", async () => {
  const people = await setupPeople();
  const feedbackId = await people.seedForeignRequest({
    authorId: "anonymous:eve@example.com",
  });
  const { conversationId, externalUserId } = await people.t.run(async (ctx) => {
    const foreign = await ctx.db.get(feedbackId);
    if (!foreign) {
      throw new Error("Foreign request was not seeded");
    }
    const { organizationId } = foreign;
    return {
      conversationId: await ctx.db.insert("supportConversations", {
        adminUnreadCount: 0,
        createdAt: 0,
        lastMessageAt: 0,
        organizationId,
        status: "open",
        updatedAt: 0,
        userId: CUSTOMER._id,
        userUnreadCount: 0,
      }),
      externalUserId: await ctx.db.insert("externalUsers", {
        createdAt: 0,
        externalId: "u_1",
        lastSeenAt: 0,
        organizationId,
      }),
    };
  });
  for (const person of [
    { feedbackId },
    { conversationId },
    { externalUserId },
  ]) {
    expect(await people.profileFor(person, ADMIN)).toBeNull();
  }
});
