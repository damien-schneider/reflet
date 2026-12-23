import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFinishAction } from "@/features/portal/hooks/use-finish-action";
import { toId } from "@/lib/convex-helpers";
import type { PortalAction } from "@/store/portal";
import {
  commentDraftsAtom,
  keptPortalActionAtom,
  signInForAtom,
  unfinishedActionAtom,
} from "@/store/portal";
import {
  allSent,
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { comments, queries, subscriptions, votes } = api.feedback;
const feedbackId = toId("feedback", "idea_1");

const comment: PortalAction = { body: "Please.", feedbackId, kind: "comment" };

const setup = (action: PortalAction | null) => {
  const store = createStore();
  store.set(signInForAtom, action);
  const view = renderHook(({ isSignedIn }) => useFinishAction(isSignedIn), {
    initialProps: { isSignedIn: false },
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
  return { signIn: () => view.rerender({ isSignedIn: true }), store };
};

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetConvex();
  answerPart(queries.get, { userVoteType: null });
  answer(subscriptions.isSubscribed, false);
});

describe("what a visitor did before signing in", () => {
  it("counts the vote once, and only after the sign-in", async () => {
    const { signIn, store } = setup({ feedbackId, kind: "vote" });
    expect(allSent()).toEqual([]);
    signIn();
    await waitFor(() =>
      expect(sentTo(votes.toggle)).toEqual([{ feedbackId, voteType: "upvote" }])
    );
    signIn();
    expect(allSent()).toHaveLength(1);
    expect(store.get(unfinishedActionAtom)).toBeNull();
  });

  it("never takes back a vote from long ago", async () => {
    answerPart(queries.get, { userVoteType: "upvote" });
    const { signIn } = setup({ feedbackId, kind: "vote" });
    signIn();
    await act(() => Promise.resolve());
    expect(allSent()).toEqual([]);
  });

  it("does not stop following an idea they followed before", async () => {
    answer(subscriptions.isSubscribed, true);
    const { signIn } = setup({ feedbackId, kind: "follow" });
    signIn();
    await act(() => Promise.resolve());
    expect(allSent()).toEqual([]);
  });

  it("posts the comment as it was written and empties the box", async () => {
    const { signIn, store } = setup(comment);
    signIn();
    await waitFor(() =>
      expect(sentTo(comments.create)).toEqual([
        { body: "Please.", feedbackId, parentId: undefined },
      ])
    );
    await waitFor(() => expect(store.get(commentDraftsAtom)).toEqual({}));
  });

  it("keeps the words when the comment did not go through", async () => {
    refuse(comments.create, new Error("Offline"));
    const { signIn, store } = setup(comment);
    signIn();
    await waitFor(() => expect(sentTo(comments.create)).toHaveLength(1));
    await act(() => Promise.resolve());
    expect(store.get(commentDraftsAtom)).toEqual({ [feedbackId]: "Please." });
  });
});

describe("what somebody signed in did before we knew it", () => {
  const start = () => {
    const page = setup(null);
    page.store.set(commentDraftsAtom, { id: feedbackId, text: "Please." });
    act(() => page.store.set(keptPortalActionAtom, comment));
    return page;
  };

  it("posts the comment once and empties the box", async () => {
    const { signIn, store } = start();
    signIn();
    await waitFor(() => expect(store.get(commentDraftsAtom)).toEqual({}));
    expect(sentTo(comments.create)).toHaveLength(1);
    expect(store.get(unfinishedActionAtom)).toBeNull();
  });

  it("leaves the words in this tab when the comment did not go through", async () => {
    refuse(comments.create, new Error("Offline"));
    const { signIn, store } = start();
    signIn();
    await waitFor(() => expect(sentTo(comments.create)).toHaveLength(1));
    await act(() => Promise.resolve());
    expect(store.get(commentDraftsAtom)).toEqual({ [feedbackId]: "Please." });
    expect(window.localStorage).toHaveLength(0);
  });

  it("does not post words that were changed in the meantime", async () => {
    const { signIn, store } = start();
    act(() =>
      store.set(commentDraftsAtom, { id: feedbackId, text: "Please, no." })
    );
    signIn();
    await act(() => Promise.resolve());
    expect(allSent()).toEqual([]);
  });
});
