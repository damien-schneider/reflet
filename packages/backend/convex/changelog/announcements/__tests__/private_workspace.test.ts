/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import {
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
  const audience = () =>
    org.as(MEMBER).query(api.changelog.announcements.queries.getAudience, {
      releaseId: org.releaseId,
    });
  return { ...org, audience, turnPrivate };
};

describe("a release of a private workspace", () => {
  test("is counted for and sent to its members alone", async () => {
    const org = await setupAudience(false);

    expect(await org.audience()).toMatchObject({
      requesters: 1,
      subscribers: 1,
      total: 1,
      unreachable: { cannotOpen: 3, noVerifiedEmail: 0, turnedOff: 0 },
    });
    await org.publish();
    await org.letEmailsLeave();

    expect((await org.sentEmails()).map(({ to }) => to)).toEqual([
      MEMBER.email,
    ]);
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
