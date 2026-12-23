import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFinishAction } from "@/features/portal/hooks/use-finish-action";
import { toId } from "@/lib/convex-helpers";
import type { PortalAction } from "@/store/portal";
import {
  askedActionIdAtom,
  commentDraftsAtom,
  keptPortalActionAtom,
  signInForAtom,
  waitingActionAtom,
} from "@/store/portal";
import {
  allSent,
  answer,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { comments, queries, subscriptions, votes } = api.feedback;
const feedbackId = toId("feedback", "idea_1");

const comment: PortalAction = { body: "Please.", feedbackId, kind: "comment" };

const IDEA = "/acme/feedback/idea_1";

const setup = (action: PortalAction | null) => {
  const store = createStore();
  store.set(signInForAtom, action);
  const finishId = store.get(askedActionIdAtom);
  const view = renderHook(({ isSignedIn }) => useFinishAction(isSignedIn), {
    initialProps: { isSignedIn: false },
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
  const signInElsewhere = () => view.rerender({ isSignedIn: true });
  return {
    /** Comes back to the address this sign-in was given. */
    signIn: () => {
      visit(finishId ? `${IDEA}?finish=${finishId}` : IDEA);
      signInElsewhere();
    },
    signInElsewhere,
    store,
  };
};

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  visit(IDEA);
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
    expect(currentAddress()).toBe(IDEA);
    signIn();
    expect(allSent()).toHaveLength(1);
    expect(store.get(waitingActionAtom)).toBeNull();
  });

  it("does nothing for somebody who signs in for another reason", async () => {
    const { signInElsewhere, store } = setup(comment);
    signInElsewhere();
    await act(() => Promise.resolve());
    expect(allSent()).toEqual([]);
    expect(store.get(commentDraftsAtom)).toEqual({ [feedbackId]: "Please." });
  });

  it("never takes back a vote from long ago", async () => {
    answerPart(queries.get, { userVoteType: "upvote" });
    const { signIn } = setup({ feedbackId, kind: "vote" });
    signIn();
    await act(() => Promise.resolve());
    expect(allSent()).toEqual([]);
  });

  it("does not stop following an idea they followed before", async () => {
    const { signIn } = setup({ feedbackId, kind: "follow" });
    signIn();
    await waitFor(() =>
      expect(sentTo(subscriptions.toggle)).toEqual([
        { feedbackId, shouldFollow: true },
      ])
    );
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
    expect(store.get(waitingActionAtom)).toBeNull();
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
