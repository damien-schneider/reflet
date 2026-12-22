import { createStore } from "jotai";
import { beforeEach, expect, it, vi } from "vitest";

const KEY = "reflet:inbox-drafts";

/** A new page load: the module and its atoms start again. */
const loadTab = async () => {
  vi.resetModules();
  const drafts = await import("@/store/inbox-drafts");
  const store = createStore();
  store.sub(drafts.conversationDraftsAtom, () => undefined);
  return { drafts, store };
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
    sofia: { note: "Angry", reply: "Hello" },
  });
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

it("changes one field of the new email at a time", async () => {
  const { drafts, store } = await loadTab();
  store.set(drafts.newEmailDraftAtom, { to: "lina@example.com" });
  store.set(drafts.newEmailDraftAtom, { subject: "Exports" });
  expect(store.get(drafts.newEmailDraftAtom)).toEqual({
    body: "",
    subject: "Exports",
    to: "lina@example.com",
  });
});
