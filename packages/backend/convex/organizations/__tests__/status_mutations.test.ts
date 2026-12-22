/// <reference types="vite/client" />

import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { seedFeedback, seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const ADMIN = { _id: "user_admin", email: "admin@example.com" };

test("deleting a status cannot move its feedback onto the status being deleted", async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const { feedbackId, statusId } = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId,
      role: "admin",
      userId: ADMIN._id,
    });
    const status = await ctx.db.insert("organizationStatuses", {
      color: "blue",
      createdAt: Date.now(),
      name: "Planned",
      order: 0,
      organizationId,
      semanticStatus: "planned",
      updatedAt: Date.now(),
    });
    const feedback = await seedFeedback(ctx, organizationId, {
      organizationStatusId: status,
    });
    return { feedbackId: feedback, statusId: status };
  });
  const asAdmin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });

  await expect(
    asAdmin.mutation(api.organizations.status_mutations.remove, {
      id: statusId,
      moveToStatusId: statusId,
    })
  ).rejects.toThrow("Move feedback to a different status before deleting");

  await t.run(async (ctx) => {
    expect(await ctx.db.get(statusId)).not.toBeNull();
    const feedback = await ctx.db.get(feedbackId);
    expect(feedback?.organizationStatusId).toBe(statusId);
  });
});

test("a status name made only of spaces is rejected", async () => {
  const t = setupTest({ authUsers: [ADMIN] });
  const organizationId = await t.run(async (ctx) => {
    const orgId = await seedOrganization(ctx);
    await ctx.db.insert("organizationMembers", {
      createdAt: Date.now(),
      organizationId: orgId,
      role: "admin",
      userId: ADMIN._id,
    });
    return orgId;
  });
  const asAdmin = t.withIdentity({ sessionId: ADMIN._id, subject: ADMIN._id });

  await expect(
    asAdmin.mutation(api.organizations.status_mutations.create, {
      color: "blue",
      name: "   ",
      organizationId,
    })
  ).rejects.toThrow("Status name can’t be empty");
});

const MEMBER = { _id: "user_member", email: "member@example.com" };
const OUTSIDER = { _id: "user_outsider", email: "outsider@example.com" };

const setupBoard = async () => {
  const t = setupTest({ authUsers: [ADMIN, MEMBER, OUTSIDER] });
  const ids = await t.run(async (ctx) => {
    const organizationId = await seedOrganization(ctx);
    for (const [userId, role] of [
      [ADMIN._id, "admin"],
      [MEMBER._id, "member"],
    ] as const) {
      await ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId,
        role,
        userId,
      });
    }
    const stage = (
      name: string,
      order: number,
      semanticStatus: "open" | "planned" | "completed"
    ) =>
      ctx.db.insert("organizationStatuses", {
        color: "blue",
        createdAt: Date.now(),
        name,
        order,
        organizationId,
        semanticStatus,
        updatedAt: Date.now(),
      });
    return {
      backlog: await stage("Backlog", 0, "open"),
      done: await stage("Done", 3, "completed"),
      next: await stage("Next", 2, "planned"),
      organizationId,
      soon: await stage("Soon", 1, "planned"),
    };
  });
  const as = (userId: string) =>
    t.withIdentity({ sessionId: userId, subject: userId });
  const stageNames = async () => {
    const stages = await as(ADMIN._id).query(api.organizations.statuses.list, {
      organizationId: ids.organizationId,
    });
    return stages.map((stage) => stage.name);
  };
  return { ...ids, as, stageNames, t };
};

test("changing the phase of a stage takes all its requests along and tells nobody", async () => {
  const { as, next, organizationId, t } = await setupBoard();
  const requestCount = 230;
  await t.run(async (ctx) => {
    for (let index = 0; index < requestCount; index++) {
      await seedFeedback(ctx, organizationId, {
        authorId: OUTSIDER._id,
        organizationStatusId: next,
        status: "planned",
      });
    }
  });

  await as(ADMIN._id).mutation(api.organizations.status_mutations.update, {
    id: next,
    semanticStatus: "completed",
  });
  await t.finishAllScheduledFunctions(() => undefined);

  await t.run(async (ctx) => {
    const requests = await ctx.db.query("feedback").collect();
    expect(requests).toHaveLength(requestCount);
    for (const request of requests) {
      expect(request).toMatchObject({
        completedAt: expect.any(Number),
        organizationStatusId: next,
        status: "completed",
      });
    }
    expect(await ctx.db.query("notifications").collect()).toEqual([]);
  });
});

test("stages are reordered inside their phase and never across phases", async () => {
  const { as, backlog, done, next, organizationId, soon, stageNames } =
    await setupBoard();
  const reorder = (orderedIds: (typeof backlog)[]) =>
    as(ADMIN._id).mutation(api.organizations.status_mutations.reorder, {
      orderedIds,
      organizationId,
    });
  expect(await stageNames()).toEqual(["Backlog", "Soon", "Next", "Done"]);

  await reorder([backlog, next, soon, done]);
  expect(await stageNames()).toEqual(["Backlog", "Next", "Soon", "Done"]);

  await expect(reorder([next, backlog, soon, done])).rejects.toThrow(
    "A stage stays with the others of its phase"
  );
  await expect(reorder([backlog, next, soon])).rejects.toThrow(
    "The stages changed"
  );
  expect(await stageNames()).toEqual(["Backlog", "Next", "Soon", "Done"]);
});

test("deleting a stage moves every request, however many, and repoints scheduled releases", async () => {
  const { as, done, next, organizationId, soon, stageNames, t } =
    await setupBoard();
  const requestCount = 120;
  const releaseId = await t.run(async (ctx) => {
    for (let index = 0; index < requestCount; index++) {
      await seedFeedback(ctx, organizationId, {
        organizationStatusId: next,
        status: "planned",
      });
    }
    return await ctx.db.insert("releases", {
      announcement: {
        emailSubscribers: true,
        moveRequestsTo: next,
        notifyVoters: true,
        pushToGithub: false,
      },
      createdAt: Date.now(),
      organizationId,
      title: "January",
      updatedAt: Date.now(),
    });
  });

  await as(ADMIN._id).mutation(api.organizations.status_mutations.remove, {
    id: next,
    moveToStatusId: soon,
  });
  await t.finishAllScheduledFunctions(() => undefined);

  expect(await stageNames()).toEqual(["Backlog", "Soon", "Done"]);
  await t.run(async (ctx) => {
    const requests = await ctx.db.query("feedback").collect();
    expect(requests.map((request) => request.organizationStatusId)).toEqual(
      new Array(requestCount).fill(soon)
    );
    const release = await ctx.db.get(releaseId);
    expect(release?.announcement?.moveRequestsTo).toBe(soon);
  });
  expect(done).toBeDefined();
});

test("members and outsiders cannot change the stages of a workspace", async () => {
  const { as, backlog, organizationId, soon, t } = await setupBoard();
  const foreignStage = await t.run(async (ctx) =>
    ctx.db.insert("organizationStatuses", {
      color: "blue",
      createdAt: Date.now(),
      name: "Theirs",
      order: 0,
      organizationId: await seedOrganization(ctx, { slug: "other" }),
      semanticStatus: "open",
      updatedAt: Date.now(),
    })
  );
  const attempts = (userId: string) => [
    as(userId).mutation(api.organizations.status_mutations.update, {
      id: soon,
      semanticStatus: "open",
    }),
    as(userId).mutation(api.organizations.status_mutations.reorder, {
      orderedIds: [backlog],
      organizationId,
    }),
    as(userId).mutation(api.organizations.status_mutations.remove, {
      id: soon,
      moveToStatusId: backlog,
    }),
  ];

  for (const attempt of attempts(MEMBER._id)) {
    await expect(attempt).rejects.toThrow("Only admins can");
  }
  for (const attempt of attempts(OUTSIDER._id)) {
    await expect(attempt).rejects.toThrow("You don't have access");
  }
  await expect(
    as(ADMIN._id).mutation(api.organizations.status_mutations.remove, {
      id: soon,
      moveToStatusId: foreignStage,
    })
  ).rejects.toThrow("Statuses must be from the same organization");
});
