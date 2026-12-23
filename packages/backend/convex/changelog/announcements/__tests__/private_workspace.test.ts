/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import {
  ADMIN,
  MEMBER,
  OUTSIDER,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "./release.fixtures";

const READER = "reader@acme.test";

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

const audienceOf = ({
  as,
  releaseId,
}: Awaited<ReturnType<typeof setupRelease>>) =>
  as(MEMBER).query(api.changelog.announcements.queries.getAudience, {
    releaseId,
  });

/** One member and three outsiders asked, two of each kind subscribed. */
const setupAudience = async (isPublic: boolean) => {
  const org = await setupRelease({ organization: { isPublic } });
  await org.vote({ userId: MEMBER._id });
  await org.vote({ userId: VOTER._id });
  await org.vote({
    externalUserId: await org.externalUser({
      email: "customer@acme.test",
      verified: true,
    }),
  });
  await org.follow({ userId: OUTSIDER._id });
  await org.subscriber({ email: MEMBER.email });
  await org.subscriber({ email: READER });
  await org.subscriber({ userId: OUTSIDER._id });
  const turnPrivate = () =>
    org.t.run((ctx) => ctx.db.patch(org.organizationId, { isPublic: false }));
  return { ...org, audience: () => audienceOf(org), turnPrivate };
};

describe("a release of a private workspace", () => {
  test("is counted for and sent to its members alone", async () => {
    const org = await setupAudience(false);

    expect(await org.audience()).toMatchObject({
      requesters: 1,
      subscribers: 1,
      total: 1,
      unreachable: { noVerifiedEmail: 0, turnedOff: 0 },
    });
    await org.publish();
    await org.letEmailsLeave();

    expect((await org.sentEmails()).map(({ to }) => to)).toEqual([
      MEMBER.email,
    ]);
  });

  test("finds a member behind any number of outsiders", async () => {
    const org = await setupRelease({ organization: { isPublic: false } });
    await org.manyVoters(450);
    await org.manyVoters(450);
    await org.manySubscribers(900);
    await org.vote({ userId: MEMBER._id });
    await org.subscriber({ email: MEMBER.email });

    expect(await audienceOf(org)).toMatchObject({
      isPartial: false,
      requesters: 1,
      requestersBlockedBy: null,
      subscribers: 1,
      subscribersBlockedBy: null,
      total: 1,
    });
    await org.publish();
    await org.letEmailsLeave();

    expect((await org.sentEmails()).map(({ to }) => to)).toEqual([
      MEMBER.email,
    ]);
  });

  test("counts a large team in full, each member once", async () => {
    const colleagues = Array.from({ length: 90 }, (_, index) => ({
      _id: `user_colleague_${index}`,
      email: `colleague${index}@example.com`,
    }));
    const org = await setupRelease({
      colleagues,
      organization: { isPublic: false },
    });
    await org.t.run((ctx) =>
      ctx.db.patch(org.feedbackId, { authorId: ADMIN._id })
    );
    for (const { _id: userId, email } of colleagues) {
      await org.vote({ userId });
      await org.follow({ userId });
      await org.subscriber({ email });
      await org.subscriber({ userId });
    }
    await org.vote({ userId: MEMBER._id, voteType: "downvote" });

    expect(await audienceOf(org)).toMatchObject({
      byReason: { author: 1, follower: 0, voter: 90 },
      inBoth: 90,
      isPartial: false,
      requesters: 91,
      subscribers: 90,
      total: 91,
    });
    await org.publish();
    await org.letEmailsLeave();

    expect(await org.release()).toMatchObject({ sentCount: 91 });
  });

  test("stays inside when the workspace turns private before the emails leave", async () => {
    const org = await setupAudience(true);
    expect((await org.audience())?.total).toBe(5);

    await org.publish();
    await org.turnPrivate();
    await org.letEmailsLeave();

    expect((await org.sentEmails()).map(({ to }) => to)).toEqual([
      MEMBER.email,
    ]);
  });

  test("stays inside when it turns private between two batches", async () => {
    const org = await setupAudience(true);
    await org.publish();
    await org.turnPrivate();

    const batch = await org.t.mutation(
      internal.changelog.announcements.letters.prepare,
      {
        recipients: [
          { email: READER, reason: "subscriber", requestIds: [] },
          {
            email: VOTER.email,
            reason: "voter",
            requestIds: [org.feedbackId],
          },
          {
            email: MEMBER.email,
            reason: "voter",
            requestIds: [org.feedbackId],
          },
        ],
        releaseId: org.releaseId,
      }
    );

    expect(batch?.letters.map(({ email }) => email)).toEqual([MEMBER.email]);
  });

  test("counts nobody outside among the subscribers of the changelog", async () => {
    const org = await setupAudience(false);

    expect(
      await org
        .as(MEMBER)
        .query(api.changelog.subscriptions.getAnnouncementAudience, {
          organizationId: org.organizationId,
        })
    ).toMatchObject({ subscriberCount: 1 });
  });
});
