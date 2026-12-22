/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { MutationCtx } from "../../_generated/server";
import {
  ADMIN,
  CUSTOMER,
  GUEST,
  MEMBER,
  OUTSIDER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../support/__tests__/team.fixtures";
import { seedFeedback } from "../../test.fixtures";

stubSupportResendKeyForFile();

type Team = Awaited<ReturnType<typeof setupSupportTeam>>;

const searchAs = (
  team: Team,
  user: { _id: string },
  search: { query: string; scope?: "requests" | "conversations" }
) =>
  team.as(user).query(api.organizations.content_search.searchWorkspace, {
    ...search,
    organizationId: team.organizationId,
  });

const NOTHING = { hasMore: false, items: [] };
const NO_RESULTS = {
  conversations: NOTHING,
  people: NOTHING,
  releases: NOTHING,
  requests: NOTHING,
  surveys: NOTHING,
};

const seedRelease = (
  ctx: MutationCtx,
  organizationId: Id<"organizations">,
  title: string
) =>
  ctx.db.insert("releases", {
    createdAt: Date.now(),
    description: "Choose **Dark** to keep the lights down.",
    organizationId,
    title,
    updatedAt: Date.now(),
    version: "4.2",
  });

const seedContent = (team: Team) =>
  team.t.run(async (ctx) => {
    const { organizationId } = team;
    const byTitle = await seedFeedback(ctx, organizationId, {
      description: "We work **nights**",
      title: "Dark mode for the dashboard",
    });
    const byDescription = await seedFeedback(ctx, organizationId, {
      description: "Our agents switch to dark at six",
      title: "Match the system theme",
    });
    await seedFeedback(ctx, organizationId, {
      deletedAt: Date.now(),
      title: "Dark trash",
    });
    await seedFeedback(ctx, organizationId, {
      isMerged: true,
      title: "Dark duplicate",
    });
    const releaseId = await seedRelease(ctx, organizationId, "Dark is here");
    const personId = await ctx.db.insert("externalUsers", {
      createdAt: Date.now(),
      email: "darko@northwind.test",
      externalId: "u_1",
      lastSeenAt: Date.now(),
      name: "Darko Novak",
      organizationId,
      verified: true,
    });
    const surveyId = await ctx.db.insert("surveys", {
      completionRate: 0,
      createdAt: Date.now(),
      createdBy: ADMIN._id,
      organizationId,
      responseCount: 3,
      status: "draft",
      title: "Dark mode check-in",
      triggerConfig: {},
      triggerType: "manual",
      updatedAt: Date.now(),
    });
    return { byDescription, byTitle, personId, releaseId, surveyId };
  });

test("finds each kind of thing by its own words, titles first", async () => {
  const team = await setupSupportTeam();
  const ids = await seedContent(team);
  const conversationId = await team.openGuestConversation();
  await team.t.run((ctx) =>
    ctx.db.patch(conversationId, {
      lastMessagePreview: "Is there a dark theme?",
    })
  );

  const results = await searchAs(team, ADMIN, { query: " dark " });

  expect(results?.requests.items.map((item) => item.id)).toEqual([
    ids.byTitle,
    ids.byDescription,
  ]);
  expect(results?.requests.items[0]).toEqual({
    id: ids.byTitle,
    snippet: "We work nights",
    stage: null,
    status: "open",
    title: "Dark mode for the dashboard",
  });
  expect(results?.conversations.items).toMatchObject([
    {
      email: GUEST.email,
      id: conversationId,
      snippet: "Is there a dark theme?",
      status: "open",
    },
  ]);
  expect(results?.releases.items).toEqual([
    {
      id: ids.releaseId,
      snippet: "Choose Dark to keep the lights down.",
      state: "draft",
      title: "Dark is here",
      version: "4.2",
    },
  ]);
  expect(results?.surveys.items).toMatchObject([
    { id: ids.surveyId, status: "draft" },
  ]);
  expect(results?.people.items).toMatchObject([
    {
      email: "darko@northwind.test",
      id: ids.personId,
      name: "Darko Novak",
      trust: "verified",
    },
  ]);
});

test("finds a conversation by the guest's address", async () => {
  const team = await setupSupportTeam();
  const conversationId = await team.openGuestConversation();
  const results = await searchAs(team, ADMIN, { query: "guest" });
  expect(results?.conversations.items.map((item) => item.id)).toEqual([
    conversationId,
  ]);
});

test("shows five per kind, and more once narrowed to one", async () => {
  const team = await setupSupportTeam();
  await team.t.run(async (ctx) => {
    for (let index = 0; index < 7; index++) {
      await seedFeedback(ctx, team.organizationId, { title: "Dark mode" });
    }
    await seedRelease(ctx, team.organizationId, "Dark is here");
  });

  const everything = await searchAs(team, ADMIN, { query: "dark" });
  expect(everything?.requests.items).toHaveLength(5);
  expect(everything?.requests.hasMore).toBe(true);

  const narrowed = await searchAs(team, ADMIN, {
    query: "dark",
    scope: "requests",
  });
  expect(narrowed?.requests.items).toHaveLength(7);
  expect(narrowed?.requests.hasMore).toBe(false);
  expect(narrowed?.releases).toEqual(NOTHING);
});

test("keeps conversations from members, and everything from outsiders", async () => {
  const team = await setupSupportTeam();
  await seedContent(team);
  const conversationId = await team.openGuestConversation();
  await team.t.run((ctx) =>
    ctx.db.patch(conversationId, { subject: "Dark theme" })
  );

  const asMember = await searchAs(team, MEMBER, { query: "dark" });
  expect(asMember?.conversations).toEqual(NOTHING);
  expect(asMember?.requests.items).toHaveLength(2);
  expect(
    await searchAs(team, MEMBER, { query: "dark", scope: "conversations" })
  ).toEqual(NO_RESULTS);

  for (const user of [OUTSIDER, CUSTOMER]) {
    expect(await searchAs(team, user, { query: "dark" })).toBeNull();
  }
});

test("never mixes in another workspace", async () => {
  const team = await setupSupportTeam();
  await team.t.run(async (ctx) => {
    const other = await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", "other"))
      .unique();
    if (!other) {
      throw new Error("Other workspace was not seeded");
    }
    await seedFeedback(ctx, other._id, { title: "Dark secret" });
    await seedRelease(ctx, other._id, "Dark secret");
  });
  expect(await searchAs(team, ADMIN, { query: "dark" })).toEqual(NO_RESULTS);
});

test("waits for two letters", async () => {
  const team = await setupSupportTeam();
  await seedContent(team);
  expect(await searchAs(team, ADMIN, { query: "d" })).toEqual(NO_RESULTS);
});
