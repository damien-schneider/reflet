import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toOrgId } from "@/lib/convex-helpers";
import type { NewEmailDraft } from "@/store/inbox-drafts";

const KEY = "reflet:inbox-drafts";

/** A new page load: the module and its atoms start again. */
const loadTab = async () => {
  vi.resetModules();
  const drafts = await import("@/store/inbox-drafts");
  const store = createStore();
  store.sub(drafts.conversationDraftsAtom, () => undefined);
  store.sub(drafts.newEmailsAtom, () => undefined);
  return {
    change: (
      organizationId: Id<"organizations">,
      change: Partial<NewEmailDraft> | null
    ) => store.set(drafts.newEmailsAtom, { change, organizationId }),
    drafts,
    emails: () => store.get(drafts.newEmailsAtom),
    store,
  };
};

beforeEach(() => window.sessionStorage.clear());

it("keeps a reply and a note apart, per conversation", async () => {
  const { drafts, store } = await loadTab();
  store.set(drafts.writeDraftAtom, {
    conversationId: "sofia",
    kind: "reply",
    text: "Hello",
  });
  store.set(drafts.writeDraftAtom, {
    conversationId: "sofia",
    kind: "note",
    text: "Angry",
  });
  expect(store.get(drafts.conversationDraftsAtom)).toEqual({
    sofia: { mode: "note", note: "Angry", reply: "Hello" },
  });
});

it("opens with what was written last, not with what was emptied", async () => {
  const { drafts, store } = await loadTab();
  const write = (kind: "note" | "reply", text: string) =>
    store.set(drafts.writeDraftAtom, { conversationId: "sofia", kind, text });
  write("note", "Angry");
  write("reply", "Hello");
  write("note", "");
  expect(store.get(drafts.conversationDraftsAtom)).toEqual({
    sofia: { mode: "reply", note: "", reply: "Hello" },
  });
});

it("fills in a reply they asked for, and leaves the note the open one", async () => {
  const { drafts, store } = await loadTab();
  const ask = () => store.set(drafts.awaitReplyAtom, "sofia");
  const write = (kind: "note" | "reply", text: string) =>
    store.set(drafts.writeDraftAtom, { conversationId: "sofia", kind, text });
  const fill = (text: string) =>
    store.set(drafts.fillReplyAtom, { conversationId: "sofia", text });

  write("reply", "Hel");
  ask();
  write("note", "Angry");
  expect(fill("Hello Sofia")).toBe("Hel");
  expect(store.get(drafts.conversationDraftsAtom)).toEqual({
    sofia: { mode: "note", note: "Angry", reply: "Hello Sofia" },
  });
  expect(fill("Nobody asked")).toBeNull();
});

it("never fills in a reply that somebody wrote or sent meanwhile", async () => {
  const { drafts, store } = await loadTab();
  const write = (text: string) =>
    store.set(drafts.writeDraftAtom, {
      conversationId: "sofia",
      kind: "reply",
      text,
    });
  store.set(drafts.awaitReplyAtom, "sofia");
  write("Done");
  write("");
  expect(
    store.set(drafts.fillReplyAtom, { conversationId: "sofia", text: "Hello" })
  ).toBeNull();
  expect(store.get(drafts.conversationDraftsAtom)).toEqual({});
});

it("survives a reload and forgets a draft that was emptied", async () => {
  const before = await loadTab();
  const write = (text: string) =>
    before.store.set(before.drafts.writeDraftAtom, {
      conversationId: "ada",
      kind: "reply",
      text,
    });
  write("Half a sente");
  const after = await loadTab();
  expect(after.store.get(after.drafts.conversationDraftsAtom).ada?.reply).toBe(
    "Half a sente"
  );
  write("");
  expect(before.store.get(before.drafts.conversationDraftsAtom)).toEqual({});
});

it("starts empty when the saved value is not a draft", async () => {
  window.sessionStorage.setItem(KEY, '{"conversations":{"ada":"text"}}');
  const { drafts, store } = await loadTab();
  expect(store.get(drafts.conversationDraftsAtom)).toEqual({});
});

describe("a new email", () => {
  const acme = toOrgId("acme");
  const halcyon = toOrgId("halcyon");

  it("changes one field at a time, and is gone once it is sent", async () => {
    const { change, emails } = await loadTab();
    change(acme, { to: "lina@example.com" });
    change(acme, { subject: "Exports" });
    expect(emails()).toEqual({
      acme: { body: "", subject: "Exports", to: "lina@example.com" },
    });
    change(acme, null);
    expect(emails()).toEqual({});
  });

  it("stays in the workspace it was written in", async () => {
    const { change, emails } = await loadTab();
    change(acme, { body: "About your contract" });
    expect(emails().halcyon).toBeUndefined();
    change(halcyon, { body: "Welcome" });

    const after = await loadTab();
    expect(after.emails()).toMatchObject({
      acme: { body: "About your contract" },
      halcyon: { body: "Welcome" },
    });
  });
});
