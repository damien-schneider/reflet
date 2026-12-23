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
  store.sub(portal.waitingActionAtom, () => undefined);
  return {
    /** Answers with what the address the sign-in returns to names it by. */
    ask: (feedbackId: Id<"feedback">, body: string): string => {
      store.set(portal.signInForAtom, { body, feedbackId, kind: "comment" });
      return store.get(portal.askedActionIdAtom) ?? "nothing";
    },
    cancel: () => store.set(portal.cancelWaitingActionAtom),
    comments: () => store.get(portal.commentDraftsAtom),
    drafts,
    portal,
    store,
    take: (id: string) => store.set(portal.waitingActionAtom, id),
    waiting: () => store.get(portal.waitingActionAtom),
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
    const id = ask(idea, "Yes, please");

    const tab = await openOtherTab();
    expect(tab.take(id)).toEqual({
      body: "Yes, please",
      feedbackId: idea,
      kind: "comment",
    });
    expect(tab.comments()).toEqual({ [idea]: "Yes, please" });
    expect(tab.take(id)).toBeNull();
    expect(keysOfBrowser()).toEqual([]);
  });

  it("shows only in the tab it was written in", async () => {
    const { ask } = await loadPage();
    ask(idea, "Yes, please");

    const reloaded = await loadPage();
    expect(reloaded.comments()).toEqual({ [idea]: "Yes, please" });

    const tab = await openOtherTab();
    expect(tab.waiting()).toBeNull();
    expect(tab.comments()).toEqual({});
  });

  it("does not go out with a sign-in it was not for", async () => {
    const { ask } = await loadPage();
    const id = ask(idea, "Yes, please");

    const tab = await openOtherTab();
    expect(tab.take("another sign-in")).toBeNull();
    const own = tab.ask(other, "Mine");
    expect(tab.take(own)).toMatchObject({ body: "Mine", feedbackId: other });
    expect(tab.take(id)).toMatchObject({ body: "Yes, please" });
  });

  it("is gone when the link came too late, words and all", async () => {
    const { ask } = await loadPage();
    const id = ask(idea, "Yes, please");

    waitTooLong();
    const tab = await openOtherTab();
    expect(tab.take(id)).toBeNull();
    expect(tab.comments()).toEqual({});
    expect(keysOfBrowser()).toEqual([]);
  });

  it("goes back into its box when this page was open for longer than that", async () => {
    const { ask, comments, take } = await loadPage();
    const id = ask(idea, "Yes, please");
    waitTooLong();
    expect(take(id)).toBeNull();
    expect(comments()).toEqual({ [idea]: "Yes, please" });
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
    const id = before.ask(idea, "Yes, please");

    const after = await loadPage();
    expect(after.take(id)).toMatchObject({ feedbackId: idea });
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
    expect(keysOfBrowser()).toEqual([]);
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
