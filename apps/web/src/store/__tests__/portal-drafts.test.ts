import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";

const idea = toId("feedback", "idea_1");
const other = toId("feedback", "idea_2");

/** A page that has just loaded: the modules and their atoms start again. */
const loadPage = async () => {
  vi.resetModules();
  const drafts = await import("@/store/portal-drafts");
  const portal = await import("@/store/portal");
  const store = createStore();
  store.sub(drafts.ideaDraftsAtom, () => undefined);
  store.sub(drafts.contactDraftsAtom, () => undefined);
  store.sub(portal.commentDraftsAtom, () => undefined);
  store.sub(portal.waitingPortalActionAtom, () => undefined);
  return {
    ask: (feedbackId: Id<"feedback">, body: string) =>
      store.set(portal.signInForAtom, { body, feedbackId, kind: "comment" }),
    comments: () => store.get(portal.commentDraftsAtom),
    drafts,
    portal,
    store,
    waiting: () => store.get(portal.waitingPortalActionAtom),
    write: (id: Id<"feedback">, text: string) =>
      store.set(portal.commentDraftsAtom, { id, text }),
  };
};

/** The link in an email opens one: nothing of the first tab is in it. */
const openOtherTab = () => {
  window.sessionStorage.clear();
  return loadPage();
};

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});
afterEach(() => vi.useRealTimers());

describe("what somebody is writing", () => {
  it("survives a reload", async () => {
    const { drafts, store, write } = await loadPage();
    store.set(drafts.ideaDraftsAtom, {
      acme: { ...drafts.EMPTY_IDEA, title: "Dark theme" },
    });
    store.set(drafts.contactDraftsAtom, { id: "acme", text: "Hello" });
    write(idea, "Yes, please");

    const after = await loadPage();
    expect(after.store.get(after.drafts.ideaDraftsAtom).acme?.title).toBe(
      "Dark theme"
    );
    expect(after.store.get(after.drafts.contactDraftsAtom)).toEqual({
      acme: "Hello",
    });
    expect(after.comments()).toEqual({ [idea]: "Yes, please" });
  });

  it("is forgotten once it is sent", async () => {
    const { comments, write } = await loadPage();
    write(idea, "Yes, please");
    write(idea, "");
    expect(comments()).toEqual({});
  });
});

describe("a comment that waits for a sign-in", () => {
  it("is there in the tab the verification link opens", async () => {
    const { ask, write } = await loadPage();
    write(idea, "Yes, please");
    ask(idea, "Yes, please");

    const tab = await openOtherTab();
    expect(tab.waiting()).toEqual({
      body: "Yes, please",
      feedbackId: idea,
      kind: "comment",
    });
    expect(tab.comments()).toEqual({ [idea]: "Yes, please" });
  });

  it("is only text in the box again when the link came too late", async () => {
    const { ask } = await loadPage();
    ask(idea, "Yes, please");

    vi.useFakeTimers({ now: Date.now() + 61 * 60 * 1000, toFake: ["Date"] });
    const tab = await openOtherTab();
    expect(tab.waiting()).toBeNull();
    expect(tab.comments()).toEqual({ [idea]: "Yes, please" });
  });

  it("is taken back when somebody changes it", async () => {
    const { ask, comments, waiting, write } = await loadPage();
    ask(idea, "Yes, please");
    write(idea, "Yes, please!");
    expect(waiting()).toBeNull();
    expect(comments()).toEqual({ [idea]: "Yes, please!" });
  });

  it("goes back into its box when they ask for something else", async () => {
    const { ask, comments, waiting } = await loadPage();
    ask(idea, "Yes, please");
    ask(other, "This one too");
    expect(waiting()).toMatchObject({ feedbackId: other });
    expect(comments()).toEqual({
      [idea]: "Yes, please",
      [other]: "This one too",
    });
  });

  it("leaves the first tab once another one has posted it", async () => {
    const { ask, comments, waiting } = await loadPage();
    ask(idea, "Yes, please");
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "reflet_portal_action",
        newValue: "null",
      })
    );
    expect(waiting()).toBeNull();
    expect(comments()).toEqual({});
  });
});
