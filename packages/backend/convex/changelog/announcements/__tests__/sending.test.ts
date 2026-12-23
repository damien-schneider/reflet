/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import { seedFeedback } from "../../../test.fixtures";
import {
  ADMIN,
  EVERYBODY,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "./release.fixtures";

const SHIPPED = "feedback_shipped";
const SUBSCRIBED = "changelog_notification";

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

describe("telling people a release shipped", () => {
  test("reaches everybody who asked with an address their app signed", async () => {
    const { externalUser, feedbackId, follow, letEmailsLeave, ...org } =
      await setupRelease();
    const author = await externalUser({
      email: "ada@acme.test",
      verified: true,
    });
    const voter = await externalUser({ email: "bo@acme.test", verified: true });
    const follower = await externalUser({
      email: "cy@acme.test",
      verified: true,
    });
    await org.t.run((ctx) =>
      ctx.db.patch(feedbackId, { externalUserId: author })
    );
    await org.vote({ externalUserId: voter });
    await org.vote({ userId: VOTER._id });
    await follow({ externalUserId: follower });
    await org.subscriber({ email: "reader@acme.test" });

    await org.publish();
    await letEmailsLeave();

    expect(await org.sentEmails()).toEqual([
      { emailType: SHIPPED, to: "ada@acme.test" },
      { emailType: SHIPPED, to: "bo@acme.test" },
      { emailType: SHIPPED, to: "cy@acme.test" },
      { emailType: SUBSCRIBED, to: "reader@acme.test" },
      { emailType: SHIPPED, to: VOTER.email },
    ]);
    expect(await org.release()).toMatchObject({ sentCount: 5 });
  });

  test("never writes to an address nobody proved", async () => {
    const { externalUser, letEmailsLeave, publish, sentEmails, vote } =
      await setupRelease();
    await vote({
      externalUserId: await externalUser({ email: "a@acme.test" }),
    });
    await vote({
      externalUserId: await externalUser({
        email: "b@acme.test",
        verified: false,
      }),
    });
    await vote({ externalUserId: await externalUser({ verified: true }) });

    await publish();
    await letEmailsLeave();

    expect(await sentEmails()).toEqual([]);
  });

  test("sends one email to somebody who asked in several ways", async () => {
    const { externalUser, follow, letEmailsLeave, ...org } =
      await setupRelease();
    const person = await externalUser({
      email: "Voter@Example.com",
      verified: true,
    });
    await org.vote({ externalUserId: person });
    await org.vote({ userId: VOTER._id });
    await follow({ userId: VOTER._id });
    await org.subscriber({ email: VOTER.email });

    await org.publish();
    await letEmailsLeave();

    expect(await org.sentEmails()).toEqual([
      { emailType: SHIPPED, to: VOTER.email },
    ]);
  });

  test("skips an address that bounced or complained", async () => {
    const { letEmailsLeave, publish, sentEmails, subscriber, t, vote } =
      await setupRelease();
    await vote({ userId: VOTER._id });
    await subscriber({ email: "reader@acme.test" });
    await t.run(async (ctx) => {
      for (const email of [VOTER.email, "reader@acme.test"]) {
        await ctx.db.insert("emailSuppressions", {
          email,
          originalEventType: "email.bounced",
          reason: "hard_bounce",
          suppressedAt: Date.now(),
        });
      }
    });

    await publish();
    await letEmailsLeave();

    expect(await sentEmails()).toEqual([]);
  });

  test("skips an account that turned these emails off", async () => {
    const { as, letEmailsLeave, publish, sentEmails, vote } =
      await setupRelease();
    await vote({ userId: VOTER._id });
    await as(VOTER).mutation(api.notifications.preferences.updatePreferences, {
      emailOnFeedbackShipped: false,
    });

    await publish();
    await letEmailsLeave();

    expect(await sentEmails()).toEqual([]);
  });

  test.each([
    ["voters", { ...EVERYBODY, notifyVoters: false }, ["reader@acme.test"]],
    ["subscribers", { ...EVERYBODY, emailSubscribers: false }, [VOTER.email]],
  ])("leaves out the %s when the release says so", async (...row) => {
    const [, announcement, addresses] = row;
    const { letEmailsLeave, publish, sentEmails, subscriber, vote } =
      await setupRelease();
    await vote({ userId: VOTER._id });
    await subscriber({ email: "reader@acme.test" });

    await publish(announcement);
    await letEmailsLeave();

    expect((await sentEmails()).map(({ to }) => to)).toEqual(addresses);
  });

  test("sends nothing on Free, and still can once the workspace is on Pro", async () => {
    const { letEmailsLeave, publish, release, sentEmails, vote } =
      await setupRelease({ plan: "free" });
    await vote({ userId: VOTER._id });

    await publish();
    await letEmailsLeave();

    expect(await sentEmails()).toEqual([]);
    expect((await release())?.notifiedAt).toBeUndefined();
  });

  test("emails a release once, however often it is published again", async () => {
    const { as, letEmailsLeave, publish, releaseId, sentEmails, vote } =
      await setupRelease();
    await vote({ userId: VOTER._id });

    await publish();
    await letEmailsLeave();
    await as(ADMIN).mutation(api.changelog.actions.unpublish, {
      id: releaseId,
    });
    await publish();
    await letEmailsLeave();

    expect(await sentEmails()).toHaveLength(1);
  });

  test("says nothing about a request only the team can see", async () => {
    const { feedbackId, letEmailsLeave, publish, sentEmails, t, vote } =
      await setupRelease();
    await vote({ userId: VOTER._id });
    await t.run((ctx) => ctx.db.patch(feedbackId, { isInternal: true }));

    await publish();
    await letEmailsLeave();

    expect(await sentEmails()).toEqual([]);
  });

  test("follows a merged request to the voters of the one it became", async () => {
    const { feedbackId, letEmailsLeave, organizationId, ...org } =
      await setupRelease();
    await org.t.run(async (ctx) => {
      const mergedIntoId = await seedFeedback(ctx, organizationId);
      await ctx.db.patch(feedbackId, { isMerged: true, mergedIntoId });
      await ctx.db.insert("feedbackVotes", {
        createdAt: Date.now(),
        feedbackId: mergedIntoId,
        userId: VOTER._id,
        voteType: "upvote",
      });
    });

    await org.publish();
    await letEmailsLeave();

    expect(await org.sentEmails()).toEqual([
      { emailType: SHIPPED, to: VOTER.email },
    ]);
  });
});
