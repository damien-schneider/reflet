/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api, internal } from "../../../_generated/api";
import type { Id } from "../../../_generated/dataModel";
import {
  ADMIN,
  CUSTOMER,
  GUEST_CREDENTIAL,
  MEMBER,
  OUTSIDER,
  OWNER,
  setupSupportTeam,
  stubSupportResendKeyForFile,
} from "../../__tests__/team.fixtures";
import { ensureThreadToken } from "../../thread_tokens";

stubSupportResendKeyForFile();

const SECRET = "Refund approved, do not tell them yet";

const addNote = (
  team: Awaited<ReturnType<typeof setupSupportTeam>>,
  conversationId: Id<"supportConversations">,
  user: { _id: string } = ADMIN
) =>
  team.as(user).mutation(api.support.notes.mutations.add, {
    body: SECRET,
    conversationId,
  });

describe("private notes", () => {
  test("are shared between admins with their author", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const noteId = await addNote(team, conversationId);

    const listAs = (user: { _id: string }) =>
      team.as(user).query(api.support.notes.queries.list, { conversationId });
    expect(await listAs(OWNER)).toMatchObject([
      {
        _id: noteId,
        author: { image: ADMIN.image, name: ADMIN.name },
        body: SECRET,
        isOwn: false,
      },
    ]);
    expect(await listAs(ADMIN)).toMatchObject([{ isOwn: true }]);

    await team
      .as(OWNER)
      .mutation(api.support.notes.mutations.remove, { noteId });
    expect(await listAs(ADMIN)).toEqual([]);
  });

  test("refuse everyone who is not an admin of the workspace", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openCustomerConversation();
    const noteId = await addNote(team, conversationId);

    for (const user of [MEMBER, OUTSIDER, CUSTOMER]) {
      expect(
        await team
          .as(user)
          .query(api.support.notes.queries.list, { conversationId })
      ).toEqual([]);
      await expect(addNote(team, conversationId, user)).rejects.toThrow();
      await expect(
        team.as(user).mutation(api.support.notes.mutations.remove, { noteId })
      ).rejects.toThrow();
    }
    await expect(
      team.t.mutation(api.support.notes.mutations.add, {
        body: SECRET,
        conversationId,
      })
    ).rejects.toThrow("You’re signed out");
  });

  test("never reach the customer’s thread, thread link, previews or unread counts", async () => {
    const team = await setupSupportTeam();
    const conversationId = await team.openGuestConversation();
    const before = await team.readConversation(conversationId);
    const token = await team.t.run((ctx) =>
      ensureThreadToken(ctx, conversationId)
    );
    await addNote(team, conversationId);

    expect(await team.readConversation(conversationId)).toEqual(before);
    for (const credential of [
      GUEST_CREDENTIAL,
      { kind: "thread" as const, token },
    ]) {
      const seen = JSON.stringify([
        await team.t.query(api.support.messages.list, {
          conversationId,
          credential,
        }),
        await team.t.query(api.support.conversations.get, {
          credential,
          id: conversationId,
        }),
      ]);
      expect(seen).not.toContain(SECRET);
    }
    const teamThread = await team
      .as(ADMIN)
      .query(api.support.messages.list, { conversationId });
    expect(JSON.stringify(teamThread)).not.toContain(SECRET);
    const inbox = await team
      .as(ADMIN)
      .query(api.support.admin.list, { organizationId: team.organizationId });
    expect(JSON.stringify(inbox)).not.toContain(SECRET);
  });

  test("never reach the chat widget", async () => {
    const team = await setupSupportTeam();
    await team.t.run((ctx) =>
      ctx.db.insert("widgets", {
        createdAt: Date.now(),
        isActive: true,
        name: "Chat",
        organizationId: team.organizationId,
        updatedAt: Date.now(),
        widgetId: "wgt_notes",
      })
    );
    const visitor = { visitorId: "v_1", widgetId: "wgt_notes" };
    const { conversationId } = await team.t.mutation(
      api.widget.public.sendMessage,
      { ...visitor, body: "Hello" }
    );
    await addNote(team, conversationId);

    expect(
      await team.t.query(api.widget.public.listMessages, visitor)
    ).toHaveLength(1);
    expect(await team.t.query(api.widget.public.getUnreadCount, visitor)).toBe(
      0
    );
  });

  test("never reach outgoing email, team alerts or the AI suggestion", async () => {
    const team = await setupSupportTeam({ pro: true });
    const conversationId = await team.openGuestConversation();
    const alertsBefore = await team.inAppRecipients();
    await addNote(team, conversationId);
    expect(await team.inAppRecipients()).toEqual(alertsBefore);

    const messageId = await team.reply(conversationId);
    const email = await team.t.query(
      internal.support.email.outbound.getDeliveryContext,
      { messageId }
    );
    expect(JSON.stringify(email)).not.toContain(SECRET);
    const aiContext = await team.t.mutation(
      internal.support.suggestions.context.prepare,
      { conversationId, userId: ADMIN._id }
    );
    expect(JSON.stringify(aiContext)).not.toContain(SECRET);
  });
});
