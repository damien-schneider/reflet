/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api, internal } from "../../_generated/api";
import {
  ADMIN,
  EVERYBODY,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "../../changelog/announcements/__tests__/release.fixtures";

const HOUR_MS = 60 * 60 * 1000;
const READER = "reader@acme.test";
const NOBODY = { ...EVERYBODY, emailSubscribers: false, notifyVoters: false };

interface Said {
  emailSubscribers?: boolean;
  feedbackStatus?: "completed";
  notifyVoters?: boolean;
  pushToGithub?: boolean;
}

const setup = async (options?: Parameters<typeof setupRelease>[0]) => {
  const org = await setupRelease(options);
  const { organizationId, releaseId } = org;
  await org.vote({ userId: VOTER._id });
  await org.subscriber({ email: READER });
  const scheduleInApp = (announcement: typeof EVERYBODY) =>
    org.as(ADMIN).mutation(api.changelog.scheduling.schedulePublish, {
      announcement,
      id: releaseId,
      scheduledPublishAt: Date.now() + HOUR_MS,
    });
  const scheduleByApi = (said: Said = {}) =>
    org.t.mutation(internal.admin_api.release_schedule.scheduleRelease, {
      ...said,
      organizationId,
      releaseId,
      scheduledPublishAt: Date.now() + 2 * HOUR_MS,
    });
  const letTheDayCome = async () => {
    vi.advanceTimersByTime(2 * HOUR_MS);
    await org.letEmailsLeave();
  };
  return { ...org, letTheDayCome, scheduleByApi, scheduleInApp };
};

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

describe("scheduling a release through the admin API", () => {
  test("keeps “tell nobody” when it only moves the day", async () => {
    const org = await setup();
    await org.scheduleInApp(NOBODY);

    expect(await org.scheduleByApi()).toEqual({
      scheduledPublishAt: Date.now() + 2 * HOUR_MS,
      success: true,
      willTell: {
        emailCount: 0,
        emailSubscribers: false,
        isPartial: false,
        notifyVoters: false,
        pushToGithub: false,
      },
    });
    await org.letTheDayCome();

    expect((await org.release())?.publishedAt).toBeDefined();
    expect(await org.sentEmails()).toEqual([]);
  });

  test("tells everybody the workspace usually tells when nobody chose", async () => {
    const org = await setup();

    expect((await org.scheduleByApi()).willTell).toEqual({
      emailCount: 2,
      emailSubscribers: true,
      isPartial: false,
      notifyVoters: true,
      pushToGithub: false,
    });
    await org.letTheDayCome();

    expect(await org.sentEmails()).toHaveLength(2);
  });

  test.each([
    ["subscribers", { emailSubscribers: false }, [VOTER.email]],
    ["voters", { notifyVoters: false }, [READER]],
  ])("leaves out the %s when the caller says so", async (_who, said, told) => {
    const org = await setup();
    await org.scheduleInApp(EVERYBODY);

    expect((await org.scheduleByApi(said)).willTell).toMatchObject({
      ...said,
      emailCount: 1,
    });
    await org.letTheDayCome();

    expect((await org.sentEmails()).map(({ to }) => to)).toEqual(told);
  });

  test("answers that no email leaves on Free", async () => {
    const org = await setup({ plan: "free" });

    expect((await org.scheduleByApi()).willTell.emailCount).toBe(0);
  });

  test("keeps the stage its requests move to, unless it says another", async () => {
    const org = await setup();
    await org.scheduleByApi({ feedbackStatus: "completed" });

    await org.scheduleByApi();
    await org.letTheDayCome();

    const request = await org.t.run((ctx) => ctx.db.get(org.feedbackId));
    expect(request?.status).toBe("completed");
  });
});
