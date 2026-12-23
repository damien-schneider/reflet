/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import {
  CUSTOMER,
  GUEST,
  MEMBER,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";
import { markContactVerified } from "../../support/email/contacts";
import { CUSTOMER_REF, setupPeople } from "./profile.fixtures";

stubSupportResendKeyForFile();

describe("a user of the customer’s own app", () => {
  test("signed: verified, with their fields but no secrets", async () => {
    const people = await setupPeople();
    const externalUserId = await people.seedAppUser({
      avatar: "https://a.test",
    });
    const mine = await people.seedRequest({
      createdAt: 3000,
      externalUserId,
      title: "Dark mode",
    });
    const theirs = await people.seedRequest({ title: "Export" });
    await people.seedVote(mine, { externalUserId });
    await people.seedVote(theirs, { externalUserId });

    const profile = await people.profileFor({ externalUserId });
    expect(profile).toMatchObject({
      appFields: [{ key: "plan", value: "Pro" }],
      email: "sofia@northwind.test",
      firstSeenAt: 1000,
      image: "https://a.test",
      isEmailConfirmed: true,
      isTeammate: false,
      kind: "verified",
      name: "Sofia Klein",
      requests: { count: 1, hasMore: false, latest: [{ id: mine }] },
      votes: { count: 1, latest: [{ id: theirs, voteType: "upvote" }] },
    });
    expect(await people.profileFor({ feedbackId: mine })).toEqual(profile);
  });

  test("not signed: named, and nothing the app said is taken for true", async () => {
    const people = await setupPeople();
    const externalUserId = await people.seedAppUser({ verified: false });
    expect(await people.profileFor({ externalUserId })).toMatchObject({
      appFields: [],
      isEmailConfirmed: false,
      kind: "named",
      name: "Sofia Klein",
    });
    const nameless = await people.seedAppUser({
      email: undefined,
      externalId: "u_x",
      name: undefined,
      verified: false,
    });
    expect(await people.profileFor({ externalUserId: nameless })).toMatchObject(
      { kind: "visitor" }
    );
  });
});

describe("someone with a Reflet account", () => {
  test("is known by what they did here, never by what they did elsewhere", async () => {
    const people = await setupPeople();
    const requestId = await people.seedRequest({ authorId: CUSTOMER._id });
    const foreignId = await people.seedForeignRequest({
      authorId: CUSTOMER._id,
      title: "Elsewhere",
    });
    const votedElsewhere = await people.seedForeignRequest();
    await people.seedVote(votedElsewhere, { userId: CUSTOMER._id });
    const conversationId = await people.openCustomerConversation();

    const profile = await people.profileFor(CUSTOMER_REF);
    expect(profile).toMatchObject({
      appFields: [],
      conversations: { count: 1, latest: [{ id: conversationId }] },
      email: CUSTOMER.email,
      isEmailConfirmed: true,
      isTeammate: false,
      kind: "portal",
      name: CUSTOMER.name,
      requests: { count: 1, latest: [{ id: requestId }] },
      votes: { count: 0, latest: [] },
    });
    expect(JSON.stringify(profile)).not.toContain(foreignId);
    expect(await people.profileFor({ conversationId })).toEqual(profile);
  });

  test("cannot be looked up by id without a trace in the workspace", async () => {
    const people = await setupPeople();
    expect(await people.profileFor(CUSTOMER_REF)).toBeNull();
    await people.seedForeignRequest({ authorId: CUSTOMER._id });
    expect(await people.profileFor(CUSTOMER_REF)).toBeNull();

    const requestId = await people.seedRequest();
    await people.t.run((ctx) =>
      ctx.db.insert("comments", {
        authorId: CUSTOMER._id,
        body: "Me too",
        createdAt: Date.now(),
        feedbackId: requestId,
        isOfficial: false,
        updatedAt: Date.now(),
      })
    );
    expect(await people.profileFor(CUSTOMER_REF)).toMatchObject({
      kind: "portal",
    });
  });

  test("teammates are marked as such", async () => {
    const people = await setupPeople();
    expect(await people.profileFor({ userId: MEMBER._id })).toMatchObject({
      isTeammate: true,
      name: MEMBER.name,
    });
  });

  test("agents, the API and guests have no profile by id", async () => {
    const people = await setupPeople();
    for (const userId of ["api", "system", "agent:Claude", "guest:abc"]) {
      expect(await people.profileFor({ userId })).toBeNull();
    }
  });
});

describe("joining records of one person", () => {
  test("an account and a signed app user meet over a verified address", async () => {
    const people = await setupPeople();
    const externalUserId = await people.seedAppUser({ email: CUSTOMER.email });
    await people.seedRequest({ externalUserId, title: "From the app" });
    await people.seedRequest({
      authorId: CUSTOMER._id,
      title: "From the portal",
    });

    for (const person of [CUSTOMER_REF, { externalUserId }]) {
      expect(await people.profileFor(person)).toMatchObject({
        appFields: [{ key: "plan", value: "Pro" }],
        kind: "verified",
        requests: { count: 2 },
      });
    }
  });

  test("one request or vote recorded under both identities counts once", async () => {
    const people = await setupPeople();
    const externalUserId = await people.seedAppUser({ email: CUSTOMER.email });
    await people.seedRequest({ authorId: CUSTOMER._id, externalUserId });
    const voted = await people.seedRequest();
    await people.seedVote(voted, { externalUserId });
    await people.seedVote(voted, { userId: CUSTOMER._id });
    expect(await people.profileFor(CUSTOMER_REF)).toMatchObject({
      requests: { count: 1 },
      votes: { count: 1 },
    });
  });

  test("a signed address does not reveal an account that never came here", async () => {
    const people = await setupPeople();
    const externalUserId = await people.seedAppUser({
      email: CUSTOMER.email,
      name: undefined,
    });
    const profile = await people.profileFor({ externalUserId });
    expect(profile?.name).toBeUndefined();
  });

  test("an unsigned app user is not joined with an account", async () => {
    const people = await setupPeople();
    await people.seedRequest({ authorId: CUSTOMER._id });
    const externalUserId = await people.seedAppUser({
      email: CUSTOMER.email,
      verified: false,
    });
    expect(await people.profileFor({ externalUserId })).toMatchObject({
      kind: "named",
      requests: { count: 0 },
    });
    expect(await people.profileFor(CUSTOMER_REF)).toMatchObject({
      kind: "portal",
    });
  });

  test("an address typed in a chat never borrows a verified identity", async () => {
    const people = await setupPeople();
    const externalUserId = await people.seedAppUser({ email: GUEST.email });
    const conversationId = await people.openGuestConversation();
    await people.t.run((ctx) =>
      markContactVerified(ctx, {
        email: GUEST.email,
        organizationId: people.organizationId,
      })
    );
    await people.receiveEmail(conversationId, {
      from: GUEST.email,
      senderAuthenticated: false,
    });

    expect(await people.profileFor({ conversationId })).toMatchObject({
      appFields: [],
      email: GUEST.email,
      isEmailConfirmed: false,
      kind: "visitor",
    });
    expect(await people.profileFor({ externalUserId })).toMatchObject({
      conversations: { count: 0 },
    });
  });

  test("an authenticated email in the conversation proves the address", async () => {
    const people = await setupPeople();
    const externalUserId = await people.seedAppUser({ email: GUEST.email });
    const conversationId = await people.openGuestConversation();
    await people.receiveEmail(conversationId, {
      from: "Guest@Example.com",
      senderAuthenticated: true,
    });

    expect(await people.profileFor({ conversationId })).toMatchObject({
      isEmailConfirmed: true,
      kind: "verified",
      name: "Sofia Klein",
    });
    expect(await people.profileFor({ externalUserId })).toMatchObject({
      conversations: { count: 1, latest: [{ id: conversationId }] },
    });
  });
});

describe("a visitor nobody vouches for", () => {
  test("a request from the widget shows what the page told us", async () => {
    const people = await setupPeople();
    const feedbackId = await people.seedRequest({
      context: {
        browser: "Chrome 141",
        os: "macOS",
        timezone: "Europe/Paris",
        url: "https://acme.test/billing",
      },
      createdAt: 7000,
    });
    expect(await people.profileFor({ feedbackId })).toMatchObject({
      isEmailConfirmed: false,
      kind: "visitor",
      requests: { count: 1, latest: [{ id: feedbackId }] },
      seen: {
        browser: "Chrome 141",
        lastSeenAt: 7000,
        os: "macOS",
        pageUrl: "https://acme.test/billing",
        timeZone: "Europe/Paris",
      },
    });
  });

  test("an address left in the widget is theirs, unconfirmed", async () => {
    const people = await setupPeople();
    const feedbackId = await people.seedRequest({
      contactEmail: "eve@example.com",
    });
    await people.seedRequest({ contactEmail: "eve@example.com" });
    expect(await people.profileFor({ feedbackId })).toMatchObject({
      email: "eve@example.com",
      isEmailConfirmed: false,
      kind: "visitor",
      requests: { count: 1, latest: [{ id: feedbackId }] },
    });
  });

  test("an address left on the portal groups its requests, unconfirmed", async () => {
    const people = await setupPeople();
    const authorId = "anonymous:eve@example.com";
    const feedbackId = await people.seedRequest({ authorId });
    await people.seedRequest({ authorId });
    expect(await people.profileFor({ feedbackId })).toMatchObject({
      email: "eve@example.com",
      isEmailConfirmed: false,
      kind: "visitor",
      requests: { count: 2 },
    });
    expect(await people.profileFor({ userId: authorId })).toMatchObject({
      email: "eve@example.com",
      requests: { count: 2 },
    });
    expect(
      await people.profileFor({ userId: "anonymous:else@example.com" })
    ).toBeNull();
    const withoutAddress = await people.seedRequest({
      authorId: "anonymous:unknown",
    });
    const profile = await people.profileFor({ feedbackId: withoutAddress });
    expect(profile).toMatchObject({ requests: { count: 1 } });
    expect(profile?.email).toBeUndefined();
  });
});
