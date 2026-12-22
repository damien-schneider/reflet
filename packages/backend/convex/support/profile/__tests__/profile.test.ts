/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import {
  ADMIN,
  CUSTOMER,
  MEMBER,
  OUTSIDER,
  OWNER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../__tests__/team.fixtures";

stubSupportResendKeyForFile();

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

type Team = Awaited<ReturnType<typeof setupSupportTeam>>;

const publicProfile = (team: Team) =>
  team.t.query(api.support.profile.queries.get, {
    organizationId: team.organizationId,
  });

const updateAs = (
  team: Team,
  user: { _id: string },
  change: { hoursText?: string; shownMemberIds?: string[] }
) =>
  team.as(user).mutation(api.support.profile.mutations.update, {
    ...change,
    organizationId: team.organizationId,
  });

const seedAnswered = (
  team: Team,
  replyMinutes: number[],
  options: { daysAgo?: number } = {}
) =>
  team.t.run(async (ctx) => {
    const createdAt = Date.now() - (options.daysAgo ?? 1) * DAY_MS;
    for (const minutes of replyMinutes) {
      await ctx.db.insert("supportConversations", {
        adminUnreadCount: 0,
        createdAt,
        firstRepliedAt: createdAt + minutes * MINUTE_MS,
        lastMessageAt: createdAt,
        organizationId: team.organizationId,
        status: "closed",
        updatedAt: createdAt,
        userId: CUSTOMER._id,
        userUnreadCount: 0,
      });
    }
  });

describe("public support profile", () => {
  test("shows nobody and no hours until an admin chooses", async () => {
    const team = await setupSupportTeam();
    expect(await publicProfile(team)).toEqual({ members: [] });
  });

  test("shows the chosen people by name and picture, never by email", async () => {
    const team = await setupSupportTeam();
    await updateAs(team, OWNER, {
      hoursText: " Mon to Fri, 9:00 to 18:00 CET ",
      shownMemberIds: [ADMIN._id, MEMBER._id],
    });

    const profile = await publicProfile(team);
    expect(profile).toEqual({
      hoursText: "Mon to Fri, 9:00 to 18:00 CET",
      members: [
        { image: ADMIN.image, name: ADMIN.name },
        { name: MEMBER.name },
      ],
    });
    expect(JSON.stringify(profile)).not.toContain("@");
    expect(JSON.stringify(profile)).not.toContain(ADMIN._id);
  });

  test("leaves out a member whose only name is their address", async () => {
    const team = await setupSupportTeam({ adminName: ADMIN.email });
    await updateAs(team, OWNER, { shownMemberIds: [ADMIN._id, MEMBER._id] });
    expect((await publicProfile(team))?.members).toEqual([
      { name: MEMBER.name },
    ]);
  });

  test("changes one part at a time and removes empty hours", async () => {
    const team = await setupSupportTeam();
    await updateAs(team, ADMIN, { hoursText: "Weekdays" });
    await updateAs(team, ADMIN, { shownMemberIds: [ADMIN._id] });
    expect(await publicProfile(team)).toMatchObject({
      hoursText: "Weekdays",
      members: [{ name: ADMIN.name }],
    });
    await updateAs(team, ADMIN, { hoursText: "  " });
    expect((await publicProfile(team))?.hoursText).toBeUndefined();
  });

  test("drops someone who left the workspace", async () => {
    const team = await setupSupportTeam();
    await updateAs(team, OWNER, { shownMemberIds: [ADMIN._id] });
    await team.t.run(async (ctx) => {
      const membership = await ctx.db
        .query("organizationMembers")
        .withIndex("by_org_user", (q) =>
          q.eq("organizationId", team.organizationId).eq("userId", ADMIN._id)
        )
        .unique();
      if (membership) {
        await ctx.db.delete(membership._id);
      }
    });
    expect((await publicProfile(team))?.members).toEqual([]);
  });

  test("is hidden with support off, and from outsiders of a private workspace", async () => {
    const team = await setupSupportTeam();
    const patch = (fields: { isPublic?: boolean; supportEnabled?: boolean }) =>
      team.t.run((ctx) => ctx.db.patch(team.organizationId, fields));

    await patch({ isPublic: false });
    expect(await publicProfile(team)).toBeNull();
    expect(
      await team.as(MEMBER).query(api.support.profile.queries.get, {
        organizationId: team.organizationId,
      })
    ).not.toBeNull();
    await patch({ isPublic: true, supportEnabled: false });
    expect(await publicProfile(team)).toBeNull();
  });

  test("only admins edit it, with at most three members of the workspace", async () => {
    const team = await setupSupportTeam();
    for (const user of [MEMBER, OUTSIDER, CUSTOMER]) {
      await expect(updateAs(team, user, { hoursText: "x" })).rejects.toThrow();
      expect(
        await team.as(user).query(api.support.profile.queries.getSettings, {
          organizationId: team.organizationId,
        })
      ).toBeNull();
    }
    await expect(
      updateAs(team, ADMIN, { shownMemberIds: [OUTSIDER._id] })
    ).rejects.toThrow("Only members");
    await expect(
      updateAs(team, ADMIN, { shownMemberIds: ["a", "b", "c", "d"] })
    ).rejects.toThrow("up to 3");
  });
});

describe("median first reply time", () => {
  test("appears from ten answered conversations in the last 90 days", async () => {
    const team = await setupSupportTeam();
    await seedAnswered(team, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    await seedAnswered(team, [500, 500, 500], { daysAgo: 120 });
    expect((await publicProfile(team))?.medianFirstReplyMs).toBeUndefined();

    await seedAnswered(team, [100]);
    expect((await publicProfile(team))?.medianFirstReplyMs).toBe(
      5.5 * MINUTE_MS
    );
  });

  test("starts at the customer's first message and ignores conversations the team started", async () => {
    const team = await setupSupportTeam();
    const answered = await team.openGuestConversation();
    await team.reply(answered);
    const { firstRepliedAt } = await team.readConversation(answered);
    expect(firstRepliedAt).toBeTypeOf("number");
    await team.reply(answered, "One more thing");
    expect((await team.readConversation(answered)).firstRepliedAt).toBe(
      firstRepliedAt
    );

    const startedByTeam = await team.openCustomerConversation();
    await team.t.run(async (ctx) => {
      const message = await ctx.db
        .query("supportMessages")
        .withIndex("by_conversation", (q) =>
          q.eq("conversationId", startedByTeam)
        )
        .unique();
      if (message) {
        await ctx.db.patch(message._id, { senderType: "admin" });
      }
    });
    await team.reply(startedByTeam);
    expect(
      (await team.readConversation(startedByTeam)).firstRepliedAt
    ).toBeUndefined();
  });
});
