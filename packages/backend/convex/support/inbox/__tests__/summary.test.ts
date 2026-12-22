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

const DAY_MS = 24 * 60 * 60 * 1000;

describe("closing date", () => {
  test("is set on close, kept from resolved to closed, and cleared on reopen", async () => {
    const team = await setupSupportTeam();
    const id = await team.openGuestConversation();
    const setStatus = (status: "closed" | "open" | "resolved") =>
      team.as(ADMIN).mutation(api.support.admin.updateStatus, { id, status });

    await setStatus("resolved");
    const { closedAt } = await team.readConversation(id);
    expect(closedAt).toBeTypeOf("number");
    await team.t.run((ctx) => ctx.db.patch(id, { closedAt: 1000 }));

    await setStatus("closed");
    expect((await team.readConversation(id)).closedAt).toBe(1000);

    await setStatus("open");
    expect((await team.readConversation(id)).closedAt).toBeUndefined();
  });

  test("is cleared when a customer or a teammate writes again", async () => {
    const team = await setupSupportTeam();
    const id = await team.openGuestConversation();
    const close = () =>
      team
        .as(ADMIN)
        .mutation(api.support.admin.updateStatus, { id, status: "closed" });

    await close();
    await team.sendAsGuest(id);
    expect(await team.readConversation(id)).toMatchObject({ status: "open" });
    expect((await team.readConversation(id)).closedAt).toBeUndefined();

    await close();
    await team.reply(id);
    const reopened = await team.readConversation(id);
    expect(reopened.status).toBe("awaiting_reply");
    expect(reopened.closedAt).toBeUndefined();
  });
});

describe("inbox summary", () => {
  const summaryFor = (
    team: Awaited<ReturnType<typeof setupSupportTeam>>,
    user: { _id: string }
  ) =>
    team.as(user).query(api.support.inbox.summary.get, {
      organizationId: team.organizationId,
    });

  test("counts who waits, what is open, what nobody took and what closed this week", async () => {
    const team = await setupSupportTeam();
    const waiting = await team.openGuestConversation();
    await team.openCustomerConversation();
    const answered = await team.openCustomerConversation();
    await team.reply(answered);
    await team.as(ADMIN).mutation(api.support.admin.assign, {
      assignedTo: ADMIN._id,
      id: waiting,
    });
    const closedNow = await team.openCustomerConversation();
    const closedLongAgo = await team.openCustomerConversation();
    const closedBeforeDatesWereStored = await team.openCustomerConversation();
    await team.as(ADMIN).mutation(api.support.admin.updateStatus, {
      id: closedNow,
      status: "closed",
    });
    await team.t.run(async (ctx) => {
      await ctx.db.patch(closedLongAgo, {
        closedAt: Date.now() - 8 * DAY_MS,
        status: "resolved",
      });
      await ctx.db.patch(closedBeforeDatesWereStored, { status: "closed" });
    });

    expect(await summaryFor(team, ADMIN)).toEqual({
      closedThisWeek: 1,
      mine: 1,
      open: 3,
      unassigned: 2,
      waiting: 2,
      waitingOnCustomers: 1,
    });
    expect(await summaryFor(team, OWNER)).toMatchObject({ mine: 0 });
  });

  test("is only for admins of the workspace", async () => {
    const team = await setupSupportTeam();
    await team.openGuestConversation();

    expect(await summaryFor(team, MEMBER)).toBeNull();
    expect(await summaryFor(team, OUTSIDER)).toBeNull();
    expect(await summaryFor(team, CUSTOMER)).toBeNull();
  });
});
