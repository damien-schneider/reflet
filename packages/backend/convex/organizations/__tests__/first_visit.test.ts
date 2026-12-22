/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  OUTSIDER,
  OWNER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";
import { seedFeedback } from "../../test.fixtures";

stubSupportResendKeyForFile();

const NOTHING_DONE = {
  firstRelease: null,
  firstRequest: null,
  hasInvited: false,
  hasLogo: false,
  isPublic: false,
  widgetSeen: false,
};

const setupNewWorkspace = async () => {
  const team = await setupSupportTeam();
  const { id: organizationId } = await team
    .as(OWNER)
    .mutation(api.organizations.mutations.create, { name: "Brand new" });
  const setupFor = (user: { _id: string }) =>
    team
      .as(user)
      .query(api.organizations.first_visit.getSetup, { organizationId });
  const join = (user: { _id: string }, role: "admin" | "member") =>
    team.t.run((ctx) =>
      ctx.db.insert("organizationMembers", {
        createdAt: Date.now(),
        organizationId,
        role,
        userId: user._id,
      })
    );
  return { ...team, join, organizationId, setupFor };
};

test("a workspace someone just created opens the welcome, once", async () => {
  const { as, organizationId, setupFor, t } = await setupNewWorkspace();
  expect(await setupFor(OWNER)).toEqual({
    showChecklist: true,
    showWelcome: true,
    steps: NOTHING_DONE,
  });
  const finish = (outcome: "completed" | "skipped") =>
    as(OWNER).mutation(api.organizations.first_visit.finishWelcome, {
      organizationId,
      outcome,
    });

  await finish("skipped");
  expect(await setupFor(OWNER)).toMatchObject({
    showChecklist: true,
    showWelcome: false,
  });

  const firstVisit = async () =>
    (await t.run((ctx) => ctx.db.get(organizationId)))?.firstVisit;
  await t.run((ctx) =>
    ctx.db.patch(organizationId, { firstVisit: { skippedAt: 1, startedAt: 0 } })
  );
  await finish("skipped");
  expect(await firstVisit()).toEqual({ skippedAt: 1, startedAt: 0 });
});

test("the checklist can be put away", async () => {
  const { as, organizationId, setupFor } = await setupNewWorkspace();
  await as(OWNER).mutation(api.organizations.first_visit.dismissChecklist, {
    organizationId,
  });
  expect(await setupFor(OWNER)).toMatchObject({
    showChecklist: false,
    showWelcome: true,
  });
});

test("the list of workspaces says how far each first visit is", async () => {
  const { as, join, organizationId } = await setupNewWorkspace();
  await join(MEMBER, "member");
  const { dismissChecklist, finishWelcome } = api.organizations.first_visit;
  const setupOf = async (user: { _id: string }) => {
    const workspaces = await as(user).query(api.organizations.queries.list);
    return workspaces.map(({ setup }) => setup);
  };
  expect(await setupOf(MEMBER)).toEqual([null, null]);
  expect(await setupOf(OWNER)).toEqual([null, "welcome"]);

  await as(OWNER).mutation(finishWelcome, {
    organizationId,
    outcome: "skipped",
  });
  expect(await setupOf(OWNER)).toEqual([null, "checklist"]);

  await as(OWNER).mutation(dismissChecklist, { organizationId });
  expect(await setupOf(OWNER)).toEqual([null, null]);
});

test("workspaces from before see neither, and closing changes nothing", async () => {
  const team = await setupSupportTeam();
  const args = { organizationId: team.organizationId };
  await team.as(OWNER).mutation(api.organizations.first_visit.finishWelcome, {
    ...args,
    outcome: "completed",
  });
  expect(
    await team.as(OWNER).query(api.organizations.first_visit.getSetup, args)
  ).toMatchObject({ showChecklist: false, showWelcome: false });
  const organization = await team.t.run((ctx) =>
    ctx.db.get(team.organizationId)
  );
  expect(organization?.firstVisit).toBeUndefined();
});

test("steps tick themselves from what really happened", async () => {
  const { as, join, organizationId, setupFor, t } = await setupNewWorkspace();
  await as(OWNER).mutation(api.organizations.mutations.update, {
    id: organizationId,
    isPublic: true,
    logo: "https://img.test/logo.png",
  });
  await join(MEMBER, "member");
  const { feedbackId, releaseId } = await t.run(async (ctx) => {
    await seedFeedback(ctx, organizationId, { deletedAt: Date.now() });
    await ctx.db.insert("feedbackInstallHosts", {
      host: "app.acme.test",
      lastSeenAt: Date.now(),
      organizationId,
    });
    const release = { createdAt: 0, organizationId, updatedAt: 0 };
    await ctx.db.insert("releases", { ...release, title: "Still a draft" });
    return {
      feedbackId: await seedFeedback(ctx, organizationId, { title: "Exports" }),
      releaseId: await ctx.db.insert("releases", {
        ...release,
        publishedAt: Date.now(),
        title: "Hello",
      }),
    };
  });

  expect(await setupFor(OWNER)).toEqual({
    showChecklist: false,
    showWelcome: true,
    steps: {
      firstRelease: { id: releaseId, title: "Hello" },
      firstRequest: { id: feedbackId, title: "Exports" },
      hasInvited: true,
      hasLogo: true,
      isPublic: true,
      widgetSeen: true,
    },
  });
});

test("a refused site does not count as installed, a chat does", async () => {
  const { organizationId, setupFor, t } = await setupNewWorkspace();
  const widgetSeen = async () => (await setupFor(OWNER))?.steps.widgetSeen;
  await t.run((ctx) =>
    ctx.db.insert("feedbackInstallHosts", {
      host: "copy.test",
      lastRefusedAt: Date.now(),
      organizationId,
    })
  );
  expect(await widgetSeen()).toBe(false);

  await t.run(async (ctx) => {
    await ctx.db.patch(organizationId, { supportEnabled: true });
    await ctx.db.insert("widgets", {
      createdAt: Date.now(),
      isActive: true,
      name: "Chat",
      organizationId,
      updatedAt: Date.now(),
      widgetId: "wgt_new",
    });
  });
  await t.mutation(api.widget.public.sendMessage, {
    body: "Hello",
    visitorId: "v_1",
    widgetId: "wgt_new",
  });
  expect(await widgetSeen()).toBe(true);
});

test("members see progress but no dialogs, and only admins close them", async () => {
  const { as, join, organizationId, setupFor } = await setupNewWorkspace();
  await join(MEMBER, "member");
  await join(ADMIN, "admin");
  expect(await setupFor(MEMBER)).toMatchObject({
    showChecklist: false,
    showWelcome: false,
    steps: { hasInvited: true },
  });
  expect(await setupFor(ADMIN)).toMatchObject({ showWelcome: true });
  expect(await setupFor(OUTSIDER)).toBeNull();

  const closeAs = async (user: { _id: string }, id: Id<"organizations">) => {
    await expect(
      as(user).mutation(api.organizations.first_visit.finishWelcome, {
        organizationId: id,
        outcome: "completed",
      })
    ).rejects.toThrow();
    await expect(
      as(user).mutation(api.organizations.first_visit.dismissChecklist, {
        organizationId: id,
      })
    ).rejects.toThrow();
  };
  for (const user of [MEMBER, OUTSIDER, CUSTOMER]) {
    await closeAs(user, organizationId);
  }
});
