import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useFinishAction } from "@/features/portal/hooks/use-finish-action";
import type { PortalAction } from "@/store/portal";
import { signInForAtom, waitingPortalActionAtom } from "@/store/portal";

const server = vi.hoisted(() => ({
  answers: {} as Record<string, unknown>,
  mutate: vi.fn(),
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    feedback: {
      comments: { create: "comment" },
      queries: { get: "idea" },
      subscriptions: { isSubscribed: "isSubscribed", toggle: "follow" },
      votes: { toggle: "vote" },
    },
  },
}));
vi.mock("convex/react", () => ({
  useConvex: () => ({
    query: (name: string) => Promise.resolve(server.answers[name]),
  }),
  useMutation: (name: string) => (args: unknown) => server.mutate(name, args),
}));

const feedbackId = "idea_1" as Id<"feedback">;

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
  window.sessionStorage.clear();
  server.answers = { idea: { userVoteType: null }, isSubscribed: false };
  server.mutate.mockReset().mockResolvedValue(null);
});

describe("what a visitor did before signing in", () => {
  it("counts the vote once, and only after the sign-in", async () => {
    const { signIn, store } = setup({ feedbackId, kind: "vote" });
    expect(server.mutate).not.toHaveBeenCalled();
    signIn();
    await waitFor(() =>
      expect(server.mutate).toHaveBeenCalledWith("vote", {
        feedbackId,
        voteType: "upvote",
      })
    );
    signIn();
    expect(server.mutate).toHaveBeenCalledTimes(1);
    expect(store.get(waitingPortalActionAtom)).toBeNull();
  });

  it("never takes back a vote from long ago", async () => {
    server.answers.idea = { userVoteType: "upvote" };
    const { signIn } = setup({ feedbackId, kind: "vote" });
    signIn();
    await act(() => Promise.resolve());
    expect(server.mutate).not.toHaveBeenCalled();
  });

  it("does not stop following an idea they followed before", async () => {
    server.answers.isSubscribed = true;
    const { signIn } = setup({ feedbackId, kind: "follow" });
    signIn();
    await act(() => Promise.resolve());
    expect(server.mutate).not.toHaveBeenCalled();
  });

  it("posts the comment as it was written", async () => {
    const { signIn } = setup({ body: "Please.", feedbackId, kind: "comment" });
    signIn();
    await waitFor(() =>
      expect(server.mutate).toHaveBeenCalledWith("comment", {
        body: "Please.",
        feedbackId,
        parentId: undefined,
      })
    );
  });
});
