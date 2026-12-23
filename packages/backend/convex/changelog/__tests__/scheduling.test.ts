/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import { seedOrganization } from "../../test.fixtures";
import {
  ADMIN,
  EVERYBODY,
  MEMBER,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "../announcements/__tests__/release.fixtures";

const HOUR_MS = 60 * 60 * 1000;
const NOBODY = { ...EVERYBODY, emailSubscribers: false, notifyVoters: false };

const setup = async () => {
  const org = await setupRelease();
  const { as, releaseId: id } = org;
  await org.vote({ userId: VOTER._id });
  await org.subscriber({ email: "reader@acme.test" });
  const schedule = (announcement?: typeof EVERYBODY) =>
    as(ADMIN).mutation(api.changelog.scheduling.schedulePublish, {
      announcement,
      id,
      scheduledPublishAt: Date.now() + HOUR_MS,
    });
  const cancel = () =>
    as(ADMIN).mutation(api.changelog.scheduling.cancelScheduledPublish, { id });
  const choose = (announcement: typeof EVERYBODY, user = ADMIN) =>
    as(user).mutation(api.changelog.scheduling.chooseAnnouncement, {
      announcement,
      id,
    });
  const letTheDayCome = async () => {
    vi.advanceTimersByTime(HOUR_MS);
    await org.letEmailsLeave();
  };
  return { ...org, cancel, choose, letTheDayCome, schedule };
};

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

describe("the emails of a scheduled release", () => {
  test("stay off when only the day comes back", async () => {
    const org = await setup();
    await org.schedule(EVERYBODY);
    await org.cancel();
    await org.choose(NOBODY);

    await org.schedule();
    await org.letTheDayCome();

    expect((await org.release())?.publishedAt).toBeDefined();
    expect(await org.sentEmails()).toEqual([]);
  });

  test("follow a choice made while it waits for its day", async () => {
    const org = await setup();
    await org.schedule(EVERYBODY);
    const before = await org.release();

    await org.choose({ ...EVERYBODY, emailSubscribers: false });

    expect(await org.release()).toMatchObject({
      scheduledJobId: before?.scheduledJobId,
      scheduledPublishAt: before?.scheduledPublishAt,
    });
    await org.letTheDayCome();
    expect((await org.sentEmails()).map(({ to }) => to)).toEqual([VOTER.email]);
  });

  test("stay off when that was chosen before the first save", async () => {
    const org = await setup();
    const create = (announcement: typeof EVERYBODY) =>
      org.as(ADMIN).mutation(api.changelog.mutations.create, {
        announcement,
        organizationId: org.organizationId,
        title: "Quiet",
      });
    const id = await create(NOBODY);

    await org.as(ADMIN).mutation(api.changelog.actions.publish, { id });
    await org.letEmailsLeave();

    expect(await org.sentEmails()).toEqual([]);
    const foreignStage = await org.t.run(async (ctx) =>
      ctx.db.insert("organizationStatuses", {
        color: "blue",
        createdAt: Date.now(),
        name: "Elsewhere",
        order: 0,
        organizationId: await seedOrganization(ctx, { slug: "elsewhere" }),
        semanticStatus: "completed",
        updatedAt: Date.now(),
      })
    );
    await expect(
      create({ ...NOBODY, moveRequestsTo: foreignStage })
    ).rejects.toThrow("Choose a stage of this workspace");
  });

  test("reach everybody when nobody chose", async () => {
    const org = await setup();

    await org.schedule();
    await org.letTheDayCome();

    expect(await org.sentEmails()).toHaveLength(2);
  });

  test("stay off when it goes out early without a new choice", async () => {
    const org = await setup();
    await org.schedule(NOBODY);

    await org
      .as(ADMIN)
      .mutation(api.changelog.actions.publish, { id: org.releaseId });
    await org.letEmailsLeave();

    expect(await org.sentEmails()).toEqual([]);
  });

  test("are for an admin to choose, until it is online", async () => {
    const org = await setup();

    await expect(org.choose(NOBODY, MEMBER)).rejects.toThrow("Only admins");
    await org.publish();
    await expect(org.choose(NOBODY)).rejects.toThrow("online already");
  });
});
