/// <reference types="vite/client" />
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import type { Doc, Id } from "../../_generated/dataModel";
import {
  ADMIN,
  MEMBER,
  OUTSIDER,
  setupRelease,
  startFakeEmailProvider,
  stopFakeEmailProvider,
  VOTER,
} from "../../changelog/announcements/__tests__/release.fixtures";

const setup = async (options: Parameters<typeof setupRelease>[0] = {}) => {
  const workspace = await setupRelease(options);
  const { as, feedbackId, t } = workspace;
  const edit = (patch: Partial<Doc<"feedback">>) =>
    t.run((ctx) => ctx.db.patch(feedbackId, patch));
  const reachFor = (viewer = MEMBER) =>
    as(viewer).query(api.notifications.reach.forRequest, { feedbackId });
  return { ...workspace, edit, reachFor };
};

beforeEach(startFakeEmailProvider);
afterEach(stopFakeEmailProvider);

describe("who hears about a request", () => {
  test("an author with an account gets both the notification and the email", async () => {
    const { edit, reachFor } = await setup();
    await edit({ authorId: VOTER._id });

    expect((await reachFor())?.author).toMatchObject({
      whyNoReleaseEmail: null,
      whyNoStageNotification: null,
    });
  });

  test("a customer signed in through the app has no account to notify, but gets the email", async () => {
    const { edit, externalUser, reachFor } = await setup();
    await edit({
      externalUserId: await externalUser({
        email: "sofia@acme.test",
        name: "Sofia",
        verified: true,
      }),
    });

    expect((await reachFor())?.author).toEqual({
      name: "Sofia",
      whyNoReleaseEmail: null,
      whyNoStageNotification: "no_account",
    });
  });

  test("an author outside a private workspace hears nothing", async () => {
    const { edit, reachFor } = await setup({
      organization: { isPublic: false },
    });
    await edit({ authorId: VOTER._id });

    expect((await reachFor())?.author).toMatchObject({
      whyNoReleaseEmail: "cannot_open",
      whyNoStageNotification: "cannot_open",
    });
  });

  test("says why an author is not told", async () => {
    const { edit, externalUser, reachFor } = await setup();

    await edit({ authorId: MEMBER._id });
    expect((await reachFor())?.author.whyNoStageNotification).toBe("is_mover");

    await edit({ authorId: "agent:cursor" });
    expect((await reachFor())?.author).toMatchObject({
      whyNoReleaseEmail: "nobody",
      whyNoStageNotification: "no_account",
    });

    await edit({
      authorId: undefined,
      externalUserId: await externalUser({ email: "unsigned@acme.test" }),
    });
    expect((await reachFor())?.author).toMatchObject({
      whyNoReleaseEmail: "no_verified_email",
      whyNoStageNotification: "no_account",
    });
  });

  test.each([
    ["waits for approval", { isApproved: false }],
    ["is for the team only", { isInternal: true }],
  ])(
    "a customer is not told about a stage while their request %s",
    async (_what, held) => {
      const { as, edit, feedbackId, organizationId, reachFor, t } =
        await setup();
      await edit({ ...held, authorId: VOTER._id });
      const stage = (name: string) =>
        as(ADMIN).mutation(api.organizations.status_mutations.create, {
          color: "blue",
          name,
          organizationId,
          semanticStatus: "planned",
        });
      const moveTo = async (
        organizationStatusId: Id<"organizationStatuses">
      ) => {
        const { notifies } = await as(ADMIN).mutation(
          api.feedback.roadmap_moves.moveOnRoadmap,
          { feedbackId, organizationStatusId }
        );
        await t.finishAllScheduledFunctions(vi.runAllTimers);
        return notifies;
      };
      const told = async () =>
        (await as(VOTER).query(api.notifications.queries.list, {})).length;

      expect((await reachFor())?.author.whyNoStageNotification).toBe(
        "cannot_open"
      );
      expect(await moveTo(await stage("Soon"))).toBeNull();
      expect(await told()).toBe(0);

      await edit({ isApproved: true, isInternal: undefined });
      expect((await reachFor())?.author.whyNoStageNotification).toBeNull();
      expect(await moveTo(await stage("Next"))).not.toBeNull();
      expect(await told()).toBe(1);
    }
  );

  test("counts the same people the release emails", async () => {
    const {
      edit,
      externalUser,
      follow,
      letEmailsLeave,
      publish,
      reachFor,
      sentEmails,
      subscriber,
      vote,
    } = await setup();
    await edit({ authorId: VOTER._id });
    await vote({ userId: VOTER._id });
    await vote({
      externalUserId: await externalUser({
        email: "sofia@acme.test",
        verified: true,
      }),
    });
    await vote({
      externalUserId: await externalUser({ email: "unsigned@acme.test" }),
    });
    await follow({ userId: OUTSIDER._id });
    await subscriber({ email: "reader@acme.test" });
    await subscriber({ confirmationToken: "waiting", email: "new@acme.test" });

    const reach = await reachFor();
    expect(reach).toMatchObject({
      changelogSubscribers: 1,
      followers: 2,
      isPartial: false,
      releaseEmails: true,
      unreachable: { noVerifiedEmail: 1, turnedOff: 0 },
    });

    await publish();
    await letEmailsLeave();
    expect(await sentEmails()).toHaveLength(4);
  });

  test("a team-only request is announced to nobody", async () => {
    const { edit, reachFor, vote } = await setup();
    await edit({ authorId: ADMIN._id, isInternal: true });
    await vote({ userId: VOTER._id });

    expect(await reachFor()).toMatchObject({
      author: { whyNoReleaseEmail: "team_only", whyNoStageNotification: null },
      followers: 0,
    });
  });

  test("on Free it says who the plan leaves out", async () => {
    const { edit, reachFor, vote } = await setup({ plan: "free" });
    await edit({ authorId: ADMIN._id });
    await vote({ userId: VOTER._id });

    expect(await reachFor()).toMatchObject({
      author: { whyNoReleaseEmail: "plan", whyNoStageNotification: null },
      followers: 1,
      releaseEmails: false,
    });
  });

  test("nobody outside the team learns it", async () => {
    const { feedbackId, reachFor, t } = await setup();

    expect(await reachFor(OUTSIDER)).toBeNull();
    await expect(
      t.query(api.notifications.reach.forRequest, { feedbackId })
    ).rejects.toThrow("You’re signed out");
  });
});
