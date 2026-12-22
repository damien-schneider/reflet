/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import { seedOrganization } from "../../test.fixtures";
import { setupTest } from "../../test.helpers";

const EMAIL = "guest@example.com";
const TOKEN = "0123456789abcdef0123456789abcdef";
const guestId = "5f0c2f0e-8a1b-4c7d-9e2f-3a4b5c6d7e8f";
const credential = { guestId, kind: "guest" } as const;

const openConversation = async () => {
  const t = setupTest();
  const organizationId = await t.run((ctx) =>
    seedOrganization(ctx, { slug: "acme", supportEnabled: true })
  );
  const id = await t.mutation(api.support.conversations.create, {
    guestEmail: EMAIL,
    guestId,
    initialMessage: "Hello",
    organizationId,
  });
  const confirmAddress = () =>
    t.run(async (ctx) => {
      const contact = await ctx.db.query("supportContacts").first();
      if (!contact) {
        throw new Error("The guest has no contact");
      }
      await ctx.db.patch(contact._id, { verifiedAt: Date.now() });
    });
  const read = () => t.query(api.support.conversations.get, { credential, id });
  return { confirmAddress, id, read, t };
};

describe("what a customer is told about replies by email", () => {
  test("asks for a confirmation until the address is confirmed", async () => {
    const { confirmAddress, read } = await openConversation();

    expect((await read())?.replyEmail).toEqual({
      address: EMAIL,
      state: "confirm",
    });

    await confirmAddress();

    expect((await read())?.replyEmail).toEqual({ address: EMAIL, state: "on" });
  });

  test("promises nothing once emails about the conversation are off", async () => {
    const { confirmAddress, id, read, t } = await openConversation();
    await confirmAddress();

    await t.run((ctx) =>
      ctx.db.insert("supportThreadTokens", { conversationId: id, token: TOKEN })
    );
    await t.mutation(api.support.email.contacts.setThreadNotifications, {
      enabled: false,
      token: TOKEN,
    });

    expect((await read())?.replyEmail).toEqual({
      address: EMAIL,
      state: "off",
    });
  });
});

describe("a conversation address", () => {
  test("finds the id and turns any other text into nothing", async () => {
    const { id, t } = await openConversation();
    const resolve = (
      text: string
    ): Promise<Id<"supportConversations"> | null> =>
      t.query(api.support.conversations.resolveId, { id: text });

    expect(await resolve(id)).toBe(id);
    expect(await resolve("not-a-conversation")).toBeNull();
  });
});
