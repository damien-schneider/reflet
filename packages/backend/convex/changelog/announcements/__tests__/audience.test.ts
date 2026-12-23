/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import {
  ADMIN,
  MEMBER,
  OUTSIDER,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "./release.fixtures";

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

type Release = Awaited<ReturnType<typeof setupRelease>>;

const audienceOf = ({ as, releaseId }: Release, viewer = MEMBER) =>
  as(viewer).query(api.changelog.announcements.queries.getAudience, {
    releaseId,
  });

const askInEveryWay = async (org: Release) => {
  const author = await org.externalUser({
    email: "ada@acme.test",
    verified: true,
  });
  await org.t.run((ctx) =>
    ctx.db.patch(org.feedbackId, { externalUserId: author })
  );
  await org.vote({ externalUserId: author });
  await org.vote({ userId: VOTER._id });
  await org.vote({ externalUserId: await org.externalUser({}) });
  await org.follow({ userId: MEMBER._id });
  await org.subscriber({ email: VOTER.email });
  await org.subscriber({ email: "reader@acme.test" });
  await org.subscriber({
    confirmationToken: "waiting",
    email: "waiting@acme.test",
  });
  await org.subscriber({ email: "left@acme.test", unsubscribedAt: Date.now() });
};

describe("who a release is announced to", () => {
  test("says before the publish exactly who gets an email after it", async () => {
    const org = await setupRelease();
    await askInEveryWay(org);

    const audience = await audienceOf(org);
    await org.publish();
    await org.letEmailsLeave();

    expect(audience).toEqual({
      byReason: { author: 1, follower: 1, voter: 1 },
      inBoth: 1,
      isPartial: false,
      linkedRequestCount: 1,
      notifiedAt: null,
      requesters: 3,
      requestersBlockedBy: null,
      subscribers: 2,
      subscribersBlockedBy: null,
      total: 4,
      unreachable: { noVerifiedEmail: 1, turnedOff: 0 },
    });
    expect(await org.sentEmails()).toHaveLength(4);
  });

  test("says why nobody is told", async () => {
    const empty = await setupRelease();
    const free = await setupRelease({ plan: "free" });
    await askInEveryWay(free);

    expect(await audienceOf(empty)).toMatchObject({
      requestersBlockedBy: "nobody_reachable",
      subscribersBlockedBy: "no_subscribers",
      total: 0,
    });
    await empty
      .as(ADMIN)
      .mutation(api.changelog.feedback_links.unlinkFeedback, {
        feedbackId: empty.feedbackId,
        releaseId: empty.releaseId,
      });
    expect(await audienceOf(empty)).toMatchObject({
      linkedRequestCount: 0,
      requestersBlockedBy: "no_requests",
    });
    expect(await audienceOf(free)).toMatchObject({
      requestersBlockedBy: "plan",
      subscribersBlockedBy: "plan",
      total: 4,
    });
  });

  test("says when the emails already left", async () => {
    const org = await setupRelease();
    await org.vote({ userId: VOTER._id });
    await org.publish();
    await org.letEmailsLeave();

    expect(await audienceOf(org)).toMatchObject({
      notifiedAt: expect.any(Number),
      requestersBlockedBy: "already_sent",
      subscribersBlockedBy: "already_sent",
    });
  });

  test("stops counting before a query reads too much, and says so", async () => {
    const org = await setupRelease();
    await org.manyVoters(400);
    await org.manyVoters(400);

    const audience = await audienceOf(org);

    expect(audience?.isPartial).toBe(true);
    expect(audience?.requesters).toBeGreaterThan(600);
  });

  test("says that nobody is told only after everybody was counted", async () => {
    const org = await setupRelease();
    await org.manyVoters(400, false);
    await org.manyVoters(400, false);
    await org.vote({ userId: VOTER._id });
    await org.subscriber({ email: "reader@acme.test" });

    expect(await audienceOf(org)).toMatchObject({
      isPartial: true,
      requesters: 0,
      requestersBlockedBy: null,
      subscribers: 0,
      subscribersBlockedBy: null,
    });
    await org.publish();
    await org.letEmailsLeave();

    expect(await org.sentEmails()).toHaveLength(2);
  });

  test("writes to everybody, however many pages that takes", async () => {
    const org = await setupRelease();
    await org.manyVoters(120);

    await org.publish();
    await org.letEmailsLeave();

    expect(await org.release()).toMatchObject({ sentCount: 120 });
  });

  test("is for the team only", async () => {
    const org = await setupRelease();

    expect(await audienceOf(org, OUTSIDER)).toBeNull();
    expect(
      await org.t.query(api.changelog.announcements.queries.getAudience, {
        releaseId: org.releaseId,
      })
    ).toBeNull();
    expect(
      await org
        .as(OUTSIDER)
        .query(api.changelog.announcements.queries.getReport, {
          releaseId: org.releaseId,
        })
    ).toBeNull();
  });
});

describe("the report of a release", () => {
  test("counts what became of its emails", async () => {
    const org = await setupRelease();
    await org.vote({ userId: VOTER._id });
    await org.subscriber({ email: "reader@acme.test" });
    await org.subscriber({ email: "bounced@acme.test" });
    await org.publish();
    await org.letEmailsLeave();
    await org.t.run(async (ctx) => {
      const [first, second, third] = await ctx.db
        .query("emailSendLog")
        .collect();
      if (!(first && second && third)) {
        throw new Error("Three emails expected");
      }
      const now = Date.now();
      await ctx.db.patch(first._id, { clickedAt: now });
      await ctx.db.patch(second._id, { deliveredAt: now });
      await ctx.db.patch(third._id, { status: "bounced" });
    });

    expect(
      await org
        .as(MEMBER)
        .query(api.changelog.announcements.queries.getReport, {
          releaseId: org.releaseId,
        })
    ).toEqual({
      bounced: 1,
      clicked: 1,
      delivered: 2,
      isPartial: false,
      notifiedAt: expect.any(Number),
      opened: 1,
      sent: 3,
    });
  });
});
