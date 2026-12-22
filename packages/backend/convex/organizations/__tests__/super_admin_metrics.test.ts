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
