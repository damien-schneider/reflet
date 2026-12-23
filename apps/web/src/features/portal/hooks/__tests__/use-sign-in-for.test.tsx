import { act, renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  useEarlyAction,
  useSignInFor,
} from "@/features/portal/hooks/use-sign-in-for";
import { toId } from "@/lib/convex-helpers";
import { authDialogOpenAtom } from "@/store/auth";
import type { PortalAction } from "@/store/portal";
import { earlyPortalActionAtom, waitingPortalActionAtom } from "@/store/portal";
import { setAuth } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const vote: PortalAction = {
  feedbackId: toId("feedback", "idea_1"),
  kind: "vote",
};

const knowWho = (isAuthenticated: boolean) =>
  setAuth({ isAuthenticated, isLoading: false });

const setup = () => {
  const store = createStore();
  const view = renderHook(
    () => {
      useEarlyAction();
      return useSignInFor();
    },
    {
      wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
    }
  );
  return { ...view, store };
};

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  setAuth({ isAuthenticated: false, isLoading: true });
});

describe("a tap before we know who it is", () => {
  it("is kept, then asks a visitor in", () => {
    const { result, store } = setup();
    act(() => result.current(vote));
    expect(store.get(earlyPortalActionAtom)).toEqual(vote);
    expect(store.get(waitingPortalActionAtom)).toBeNull();

    knowWho(false);
    expect(store.get(earlyPortalActionAtom)).toBeNull();
    expect(store.get(waitingPortalActionAtom)).toEqual(vote);
    expect(store.get(authDialogOpenAtom)).toBe(true);
  });

  it("is finished without a question for somebody signed in", () => {
    const { result, store } = setup();
    act(() => result.current(vote));
    knowWho(true);
    expect(store.get(waitingPortalActionAtom)).toEqual(vote);
    expect(store.get(authDialogOpenAtom)).toBe(false);
  });
});
