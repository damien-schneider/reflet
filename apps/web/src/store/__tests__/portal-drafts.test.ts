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
  store.sub(portal.unfinishedActionAtom, () => undefined);
  return {
    ask: (feedbackId: Id<"feedback">, body: string) =>
      store.set(portal.signInForAtom, { body, feedbackId, kind: "comment" }),
    cancel: () => store.set(portal.cancelWaitingActionAtom),
    comments: () => store.get(portal.commentDraftsAtom),
    drafts,
    portal,
    store,
    take: () => store.set(portal.unfinishedActionAtom),
    waiting: () => store.get(portal.unfinishedActionAtom),
    write: (id: Id<"feedback">, text: string) =>
      store.set(portal.commentDraftsAtom, { id, text }),
  };
};

/** The link in an email opens one: nothing of the first tab is in it. */
const openOtherTab = () => {
  window.sessionStorage.clear();
  return loadPage();
};

/** The link works for an hour. */
const waitTooLong = () =>
  vi.useFakeTimers({ now: Date.now() + 61 * 60 * 1000, toFake: ["Date"] });

const keysOfBrowser = () => Object.keys(window.localStorage);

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

  it("is gone when the link came too late, words and all", async () => {
    const { ask } = await loadPage();
    ask(idea, "Yes, please");

    waitTooLong();
    const tab = await openOtherTab();
    expect(tab.waiting()).toBeNull();
    expect(tab.comments()).toEqual({});
    expect(keysOfBrowser()).toEqual([]);
  });

  it("is not posted from a page that was open for longer than that", async () => {
    const { ask, comments, take } = await loadPage();
    ask(idea, "Yes, please");
    waitTooLong();
    expect(take()).toBeNull();
    expect(comments()).toEqual({});
    expect(keysOfBrowser()).toEqual([]);
  });

  it("is a draft of this tab only once they close the question", async () => {
    const { ask, cancel, comments, waiting } = await loadPage();
    ask(idea, "Yes, please");
    cancel();
    expect(waiting()).toBeNull();
    expect(comments()).toEqual({ [idea]: "Yes, please" });
    expect(keysOfBrowser()).toEqual([]);

    const tab = await openOtherTab();
    expect(tab.waiting()).toBeNull();
    expect(tab.comments()).toEqual({});
  });

  it("joins the other drafts of the tab, also where no box is open", async () => {
    const before = await loadPage();
    before.write(other, "Half a thought");
    before.ask(idea, "Yes, please");

    const after = await loadPage();
    expect(after.take()).toMatchObject({ feedbackId: idea });
    expect((await loadPage()).comments()).toEqual({
      [idea]: "Yes, please",
      [other]: "Half a thought",
    });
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
    window.localStorage.removeItem("reflet_portal_action");
    window.dispatchEvent(
      new StorageEvent("storage", { key: "reflet_portal_action" })
    );
    expect(waiting()).toBeNull();
    expect(comments()).toEqual({});
  });
});
