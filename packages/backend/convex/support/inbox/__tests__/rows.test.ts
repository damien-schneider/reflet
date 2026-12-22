/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import {
  ADMIN,
  CUSTOMER,
  GUEST,
  GUEST_CREDENTIAL,
  MEMBER,
  OUTSIDER,
  OWNER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../__tests__/team.fixtures";

stubSupportResendKeyForFile();

const CHROME_ON_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";

type Team = Awaited<ReturnType<typeof setupSupportTeam>>;

const listAs = (
  team: Team,
  user: { _id: string },
  filter: { assignedTo?: string | null } = {}
) =>
  team.as(user).query(api.support.admin.list, {
    ...filter,
    organizationId: team.organizationId,
  });

describe("inbox rows", () => {
  test("say who wrote last, and whether it was the viewer", async () => {
    const team = await setupSupportTeam();
    const guestThread = await team.openGuestConversation();
    const customerThread = await team.openCustomerConversation();
    await team.reply(guestThread);

    const rows = await listAs(team, ADMIN);
    const byId = new Map(rows.map((row) => [row._id, row.lastMessage]));
    expect(byId.get(guestThread)).toMatchObject({
      isViewer: true,
      senderName: ADMIN.name,
      senderType: "admin",
    });
    expect(byId.get(customerThread)).toEqual({
      isRead: false,
      isViewer: false,
      senderName: CUSTOMER.name,
      senderType: "user",
    });

    const [ownerRow] = await listAs(team, OWNER);
    expect(ownerRow?.lastMessage).toMatchObject({
      isViewer: false,
      senderName: ADMIN.name,
    });
  });

  test("carry the bounce of the last reply", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const messageId = await team.reply(conversationId);
    await team.t.run(async (ctx) => {
      const sendLogId = await ctx.db.insert("emailSendLog", {
        emailType: "support_reply",
        organizationId: team.organizationId,
        resendEmailId: "email_1",
        sentAt: Date.now(),
        status: "bounced",
        subject: "Re: export",
        to: GUEST.email,
      });
      await ctx.db.patch(messageId, {
        outboundEmail: {
          mode: "full",
          rfcMessageId: "<1@test>",
          sendLogId,
          status: "sent",
        },
      });
    });

    const [row] = await listAs(team, ADMIN);
    expect(row?.lastMessage?.delivery).toEqual({
      deliveryStatus: "bounced",
      direction: "outbound",
      mode: "full",
    });
  });

  test("describe the visitor's page and device for chat conversations only", async () => {
    const team = await setupSupportTeam();
    await team.openCustomerConversation();
    await team.t.run((ctx) =>
      ctx.db.insert("widgets", {
        createdAt: Date.now(),
        isActive: true,
        name: "Chat",
        organizationId: team.organizationId,
        updatedAt: Date.now(),
        widgetId: "wgt_rows",
      })
    );
    const { conversationId } = await team.t.mutation(
      api.widget.public.sendMessage,
      {
        body: "Hello",
        metadata: {
          language: "fr-FR",
          timeZone: "Europe/Paris",
          url: "https://app.acme.test/billing",
          userAgent: CHROME_ON_MAC,
        },
        visitorId: "v_1",
        widgetId: "wgt_rows",
      }
    );

    const rows = await listAs(team, ADMIN);
    const chat = rows.find((row) => row._id === conversationId);
    expect(chat?.visitor).toMatchObject({
      browser: "Chrome 141",
      language: "fr-FR",
      os: "macOS",
      pageUrl: "https://app.acme.test/billing",
      timeZone: "Europe/Paris",
    });
    expect(
      rows.find((row) => row._id !== conversationId)?.visitor
    ).toBeUndefined();

    const detail = await team.as(ADMIN).query(api.support.conversations.get, {
      id: conversationId,
    });
    expect(detail?.visitor?.pageUrl).toBe("https://app.acme.test/billing");
  });

  test("filter by teammate and by nobody, newest first", async () => {
    const team = await setupSupportTeam();
    const mine = await team.openGuestConversation();
    const nobody = await team.openCustomerConversation();
    await team.as(ADMIN).mutation(api.support.admin.assign, {
      assignedTo: ADMIN._id,
      id: mine,
    });

    const idsFor = async (assignedTo?: string | null) =>
      (await listAs(team, ADMIN, { assignedTo })).map((row) => row._id);
    expect(await idsFor()).toEqual([nobody, mine]);
    expect(await idsFor(ADMIN._id)).toEqual([mine]);
    expect(await idsFor(null)).toEqual([nobody]);
  });

  test("stay with the workspace's admins", async () => {
    const team = await setupSupportTeam();
    await team.openGuestConversation();

    expect(await listAs(team, MEMBER)).toEqual([]);
    expect(await listAs(team, OUTSIDER)).toEqual([]);
    expect(await listAs(team, CUSTOMER)).toEqual([]);
    expect(await listAs(team, OWNER)).toHaveLength(1);
  });
});

describe("what the customer sees of a conversation", () => {
  const TEAM_ONLY_FIELDS = [
    "adminUnreadCount",
    "assignedTo",
    "assignedUser",
    "closedAt",
    "customerNoticeSentAt",
    "emailChannel",
    "firstRepliedAt",
    "guestId",
    "linkedFeedbackId",
    "userId",
    "visitor",
  ];

  const expectNoTeamFields = (view: object | null | undefined) => {
    expect(view).toBeTruthy();
    for (const field of TEAM_ONLY_FIELDS) {
      expect(view).not.toHaveProperty(field);
    }
  };

  const assignAndReply = async (
    team: Team,
    conversationId: Id<"supportConversations">
  ) => {
    await team.reply(conversationId);
    await team.as(ADMIN).mutation(api.support.admin.assign, {
      assignedTo: ADMIN._id,
      id: conversationId,
    });
  };

  test("never includes the assignee or any other team field", async () => {
    const team = await setupSupportTeam();
    const guestThread = await team.openGuestConversation();
    const customerThread = await team.openCustomerConversation();
    await assignAndReply(team, guestThread);
    await assignAndReply(team, customerThread);

    const [asGuest] = await team.t.query(
      api.support.conversations.listForGuest,
      { guestId: GUEST.id, organizationId: team.organizationId }
    );
    expectNoTeamFields(asGuest);
    const [asCustomer] = await team
      .as(CUSTOMER)
      .query(api.support.conversations.listForUser, {
        organizationId: team.organizationId,
      });
    expectNoTeamFields(asCustomer);
    expectNoTeamFields(
      await team.t.query(api.support.conversations.get, {
        credential: GUEST_CREDENTIAL,
        id: guestThread,
      })
    );
    expectNoTeamFields(
      await team
        .as(CUSTOMER)
        .query(api.support.conversations.get, { id: customerThread })
    );
  });
});
