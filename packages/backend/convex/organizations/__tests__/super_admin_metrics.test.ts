import { afterEach, expect, test, vi } from "vitest";
import { api } from "../../_generated/api";
import { authComponent } from "../../auth/auth";
import {
  API_ACTOR_ID,
  agentActorId,
  SYSTEM_ACTOR_ID,
} from "../../shared/actors";
import { PLATFORM_ADMIN_ISSUER } from "../../shared/platform_admin";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = {
  _id: "admin",
  email: "admin@reflet.app",
  name: "Ada Admin",
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test("recent activity names API, system and agent actors without resolving them as users", async () => {
  const testClient = setupTest({ authUsers: [ADMIN] });
  await testClient.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    for (const [index, authorId] of [
      API_ACTOR_ID,
      SYSTEM_ACTOR_ID,
      ADMIN._id,
      agentActorId("triage-bot"),
    ].entries()) {
      await ctx.db.insert("activityLogs", {
        action: `action_by_${authorId}`,
        authorId,
        createdAt: index,
        organizationId,
      });
    }
  });
  const resolveAuthUser = authComponent.getAnyUserById.bind(authComponent);
  vi.spyOn(authComponent, "getAnyUserById").mockImplementation((ctx, id) =>
    id === ADMIN._id
      ? resolveAuthUser(ctx, id)
      : Promise.reject(
          new Error("Invalid argument `id` for `db.get`: Unable to decode ID")
        )
  );

  const activity = await testClient
    .withIdentity({
      issuer: PLATFORM_ADMIN_ISSUER,
      subject: "damien-schneider",
    })
    .query(api.organizations.super_admin_metrics.getRecentActivity, {});

  expect(
    Object.fromEntries(activity.map((entry) => [entry.action, entry.userName]))
  ).toEqual({
    [`action_by_${ADMIN._id}`]: ADMIN.name,
    [`action_by_${API_ACTOR_ID}`]: "API",
    [`action_by_${SYSTEM_ACTOR_ID}`]: "System",
    [`action_by_${agentActorId("triage-bot")}`]: "triage-bot",
  });
});

test("trends count what each of the last days brought, without deleted requests", async () => {
  vi.useFakeTimers({ now: Date.UTC(2026, 2, 10, 12), toFake: ["Date"] });
  const testClient = setupTest({ authUsers: [ADMIN] });
  const at = (day: number) => Date.UTC(2026, 2, day, 23, 59);
  await testClient.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    const feedbackId = await seedFeedback(ctx, organizationId, {
      createdAt: at(9),
    });
    await seedFeedback(ctx, organizationId, { createdAt: at(8) });
    await seedFeedback(ctx, organizationId, {
      createdAt: at(9),
      deletedAt: at(9),
    });
    await ctx.db.insert("feedbackVotes", {
      createdAt: Date.UTC(2026, 2, 10),
      feedbackId,
      userId: "voter",
      voteType: "upvote",
    });
  });

  const trends = await testClient
    .withIdentity({
      issuer: PLATFORM_ADMIN_ISSUER,
      subject: "damien-schneider",
    })
    .query(api.organizations.super_admin_metrics.getTrends, { days: 2 });

  expect(trends).toEqual([
    expect.objectContaining({ date: "2026-03-09", feedback: 1, votes: 0 }),
    expect.objectContaining({ date: "2026-03-10", feedback: 0, votes: 1 }),
  ]);
});

const asPlatformAdmin = (testClient: ReturnType<typeof setupTest>) =>
  testClient.withIdentity({
    issuer: PLATFORM_ADMIN_ISSUER,
    subject: "damien-schneider",
  });

test("the most voted requests come from every workspace, without the trash", async () => {
  const testClient = setupTest({ authUsers: [ADMIN], maxDocumentsRead: 50 });
  await testClient.run(async (ctx) => {
    const acmeId = await seedOrganization(ctx);
    const otherId = await seedOrganization(ctx, { name: "Other", slug: "o" });
    for (let index = 0; index < 200; index++) {
      await seedFeedback(ctx, acmeId, { title: "Quiet", voteCount: 1 });
      await seedFeedback(ctx, acmeId, { deletedAt: 1, voteCount: 99 });
    }
    await seedFeedback(ctx, otherId, { title: "Loud", voteCount: 9 });
    await seedFeedback(ctx, acmeId, { title: "Louder", voteCount: 12 });
  });

  const top = await asPlatformAdmin(testClient).query(
    api.organizations.super_admin_metrics.getTopVotedFeedback,
    { limit: 3 }
  );

  expect(
    top.map(({ organizationName, title }) => [organizationName, title])
  ).toEqual([
    ["Acme", "Louder"],
    ["Other", "Loud"],
    ["Acme", "Quiet"],
  ]);
});

test("trends do not read what is older than the days asked for", async () => {
  const start = Date.UTC(2026, 2, 1, 12);
  vi.useFakeTimers({ now: start, toFake: ["Date"] });
  const testClient = setupTest({ authUsers: [ADMIN], maxDocumentsRead: 50 });
  const add = (count: number) =>
    testClient.run(async (ctx) => {
      const organizationId = await seedOrganization(ctx);
      for (let index = 0; index < count; index++) {
        await seedFeedback(ctx, organizationId);
      }
    });
  await add(200);
  vi.setSystemTime(start + 9 * 24 * 60 * 60 * 1000);
  await add(4);

  const trends = await asPlatformAdmin(testClient).query(
    api.organizations.super_admin_metrics.getTrends,
    { days: 3 }
  );

  expect(trends.map(({ date, feedback }) => [date, feedback])).toEqual([
    ["2026-03-08", 0],
    ["2026-03-09", 0],
    ["2026-03-10", 4],
  ]);
});
