/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import { insertIncident } from "../../status/__tests__/status_seed.fixture";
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

type Team = Awaited<ReturnType<typeof setupSupportTeam>>;

const waitingFor = (team: Team, user: { _id: string }) =>
  team.as(user).query(api.organizations.waiting.get, {
    organizationId: team.organizationId,
  });

const statusFor = (team: Team, user: { _id: string }) =>
  team.as(user).query(api.organizations.waiting.getStatus, {
    organizationId: team.organizationId,
  });

const seedRequest = (team: Team, overrides: Partial<Doc<"feedback">> = {}) =>
  team.t.run((ctx) =>
    seedFeedback(ctx, team.organizationId, {
      authorId: CUSTOMER._id,
      ...overrides,
    })
  );

const seedMonitor = (
  ctx: MutationCtx,
  team: Team,
  monitor: Partial<Doc<"statusMonitors">> &
    Pick<Doc<"statusMonitors">, "name" | "status">
) =>
  ctx.db.insert("statusMonitors", {
    alertThreshold: 3,
    checkIntervalMinutes: 5,
    consecutiveFailures: 0,
    createdAt: Date.now(),
    isPublic: true,
    organizationId: team.organizationId,
    updatedAt: Date.now(),
    url: "https://acme.test",
    ...monitor,
  });

const seedSurvey = (ctx: MutationCtx, team: Team) =>
  ctx.db.insert("surveys", {
    completionRate: 0,
    createdAt: Date.now(),
    createdBy: ADMIN._id,
    organizationId: team.organizationId,
    responseCount: 2,
    status: "active",
    title: "NPS",
    triggerConfig: {},
    triggerType: "manual",
    updatedAt: Date.now(),
  });

const seedResponse = (
  ctx: MutationCtx,
  team: Team,
  response: Pick<Doc<"surveyResponses">, "status" | "surveyId">
) =>
  ctx.db.insert("surveyResponses", {
    organizationId: team.organizationId,
    startedAt: Date.now(),
    ...response,
  });

const ALL_UP = {
  affectedMonitors: [],
  level: "operational",
  openIncidents: 0,
  trouble: null,
  worstSeverity: null,
};

test("a new workspace has nothing waiting and no status to show", async () => {
  const team = await setupSupportTeam();
  expect(await waitingFor(team, OWNER)).toEqual({
    changelog: { drafts: 0, scheduled: 0 },
    feedback: { firstAnswer: 0, pendingReview: 0 },
    inbox: { waiting: 0 },
    roadmap: { inReview: 0 },
    surveys: { responsesThisWeek: 0 },
  });
  expect(await statusFor(team, OWNER)).toEqual({
    ...ALL_UP,
    level: "no_monitors",
  });
});

test("counts conversations until the team answers, for admins only", async () => {
  const team = await setupSupportTeam();
  const conversationId = await team.openGuestConversation();
  await team.openCustomerConversation();
  expect((await waitingFor(team, ADMIN))?.inbox).toEqual({ waiting: 2 });

  await team.reply(conversationId);
  expect((await waitingFor(team, ADMIN))?.inbox).toEqual({ waiting: 1 });
  expect((await waitingFor(team, MEMBER))?.inbox).toBeNull();
});

test("counts requests nobody answered, whether or not the date is stored", async () => {
  const team = await setupSupportTeam();
  await seedRequest(team);
  await seedRequest(team, { status: "under_review" });
  await seedRequest(team, { authorId: MEMBER._id });
  await seedRequest(team, { firstAnsweredAt: Date.now() });
  await seedRequest(team, { status: "planned" });
  await seedRequest(team, { deletedAt: Date.now() });
  const answeredBeforeDatesWereStored = await seedRequest(team, {
    commentCount: 1,
  });
  const onlyDiscussedInternally = await seedRequest(team, { commentCount: 1 });
  await team.t.run(async (ctx) => {
    for (const [feedbackId, isInternal] of [
      [answeredBeforeDatesWereStored, false],
      [onlyDiscussedInternally, true],
    ] as const) {
      await ctx.db.insert("comments", {
        authorId: ADMIN._id,
        body: "We are on it",
        createdAt: Date.now(),
        feedbackId,
        isInternal,
        isOfficial: false,
        updatedAt: Date.now(),
      });
    }
  });

  const waiting = await waitingFor(team, MEMBER);
  expect(waiting?.feedback.firstAnswer).toBe(3);
  expect(waiting?.roadmap.inReview).toBe(1);
});

test("counts requests to review without rejected, internal or trashed ones", async () => {
  const team = await setupSupportTeam();
  await seedRequest(team, { isApproved: false });
  await seedRequest(team, { isApproved: false, isInternal: true });
  await seedRequest(team, {
    isApproved: false,
    publicationRejectedAt: Date.now(),
  });
  await seedRequest(team, { deletedAt: Date.now(), isApproved: false });

  expect((await waitingFor(team, ADMIN))?.feedback.pendingReview).toBe(1);
});

test("tells drafts from scheduled releases and names the next date", async () => {
  const team = await setupSupportTeam();
  const soon = Date.now() + 60_000;
  await team.t.run(async (ctx) => {
    for (const dates of [
      {},
      { scheduledPublishAt: soon + 60_000 },
      { scheduledPublishAt: soon },
      { publishedAt: Date.now() },
    ]) {
      await ctx.db.insert("releases", {
        createdAt: Date.now(),
        organizationId: team.organizationId,
        title: "Release",
        updatedAt: Date.now(),
        ...dates,
      });
    }
  });
  expect((await waitingFor(team, ADMIN))?.changelog).toEqual({
    drafts: 1,
    nextScheduledAt: soon,
    scheduled: 2,
  });
});

test("names what is slow, failing or down, worst first, and ignores paused monitors", async () => {
  const team = await setupSupportTeam();
  const addMonitor = (
    monitor: Pick<Doc<"statusMonitors">, "name" | "status"> & {
      consecutiveFailures?: number;
    }
  ) => team.t.run((ctx) => seedMonitor(ctx, team, monitor));
  await addMonitor({ name: "Site", status: "operational" });
  await addMonitor({ name: "Old", status: "paused" });
  expect(await statusFor(team, ADMIN)).toEqual(ALL_UP);

  await addMonitor({ name: "API", status: "degraded" });
  expect(await statusFor(team, ADMIN)).toEqual({
    ...ALL_UP,
    affectedMonitors: ["API"],
    level: "degraded",
    trouble: "slow",
  });

  await addMonitor({
    consecutiveFailures: 1,
    name: "Login",
    status: "degraded",
  });
  expect(await statusFor(team, ADMIN)).toMatchObject({
    affectedMonitors: ["Login"],
    level: "degraded",
    trouble: "failing",
  });

  await addMonitor({ name: "Files", status: "major_outage" });
  expect(await statusFor(team, ADMIN)).toMatchObject({
    affectedMonitors: ["Files"],
    level: "major_outage",
    trouble: "down",
  });
});

test("an open incident is never all systems up, whatever the monitors say", async () => {
  const team = await setupSupportTeam();
  await team.t.run(async (ctx) => {
    await seedMonitor(ctx, team, { name: "Site", status: "operational" });
    await insertIncident(ctx, team.organizationId, {
      severity: "critical",
      status: "resolved",
    });
  });
  expect(await statusFor(team, ADMIN)).toEqual(ALL_UP);

  const declare = (severity: Doc<"statusIncidents">["severity"]) =>
    team.t.run((ctx) =>
      insertIncident(ctx, team.organizationId, {
        severity,
        status: "monitoring",
      })
    );
  await declare("minor");
  expect(await statusFor(team, ADMIN)).toEqual({
    ...ALL_UP,
    level: "degraded",
    openIncidents: 1,
    worstSeverity: "minor",
  });

  await declare("critical");
  expect(await statusFor(team, ADMIN)).toEqual({
    ...ALL_UP,
    level: "major_outage",
    openIncidents: 2,
    worstSeverity: "critical",
  });
});

test("a crowd of unfinished answers does not hide the completed ones", async () => {
  const team = await setupSupportTeam();
  await team.t.run(async (ctx) => {
    const surveyId = await seedSurvey(ctx, team);
    for (let index = 0; index < 100; index++) {
      await seedResponse(ctx, team, { status: "abandoned", surveyId });
    }
    await seedResponse(ctx, team, { status: "completed", surveyId });
  });
  expect((await waitingFor(team, MEMBER))?.surveys).toEqual({
    responsesThisWeek: 1,
  });
});

test("counts survey answers completed this week", async () => {
  const team = await setupSupportTeam();
  await team.t.run(async (ctx) => {
    const surveyId = await seedSurvey(ctx, team);
    await seedResponse(ctx, team, { status: "completed", surveyId });
    await seedResponse(ctx, team, { status: "abandoned", surveyId });
  });
  expect((await waitingFor(team, MEMBER))?.surveys).toEqual({
    responsesThisWeek: 1,
  });
});

test("tells people outside the workspace nothing", async () => {
  const team = await setupSupportTeam();
  await team.openGuestConversation();
  expect(await waitingFor(team, OUTSIDER)).toBeNull();
  expect(await waitingFor(team, CUSTOMER)).toBeNull();
  expect(await statusFor(team, OUTSIDER)).toBeNull();
  expect(
    await team.t.query(api.organizations.waiting.get, {
      organizationId: team.organizationId,
    })
  ).toBeNull();
});

test("the workspace list says role, size, plan and what waits, without billing or domain secrets", async () => {
  const team = await setupSupportTeam({ pro: true });
  await team.openGuestConversation();
  await seedRequest(team, { isApproved: false });
  await team.t.run((ctx) =>
    ctx.db.patch(team.organizationId, {
      customDomain: "feedback.acme.test",
      customDomainChallengeToken: "challenge",
      stripeCustomerId: "cus_1",
      stripeSubscriptionId: "sub_1",
    })
  );
  const listAs = (user: { _id: string }) =>
    team.as(user).query(api.organizations.queries.list);

  const [asAdmin] = await listAs(ADMIN);
  expect(asAdmin).toMatchObject({
    _id: team.organizationId,
    memberCount: 3,
    name: "Acme",
    plan: "pro",
    role: "admin",
    slug: "acme",
    waiting: { conversations: 1, reviews: 1 },
  });
  for (const secret of [
    "customDomainChallengeToken",
    "stripeCustomerId",
    "stripeSubscriptionId",
  ]) {
    expect(asAdmin).not.toHaveProperty(secret);
  }

  const [asMember] = await listAs(MEMBER);
  expect(asMember).toMatchObject({ role: "member", waiting: null });
  const asOutsider = await listAs(OUTSIDER);
  expect(asOutsider.map((org) => org.slug)).toEqual(["other"]);
  expect(await listAs(CUSTOMER)).toEqual([]);
});
