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
import { keptPortalActionAtom } from "@/store/portal";
import { WAITING_ACTION_KEY } from "@/store/tab-atom";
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

/** What every tab of this browser can read. */
const inBrowser = () => window.localStorage.getItem(WAITING_ACTION_KEY);

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  setAuth({ isAuthenticated: false, isLoading: true });
});

describe("a tap before we know who it is", () => {
  it("is kept, then asks a visitor in", () => {
    const { result, store } = setup();
    act(() => result.current(vote));
    expect(store.get(keptPortalActionAtom)).toEqual(vote);
    expect(inBrowser()).toBeNull();

    knowWho(false);
    expect(store.get(keptPortalActionAtom)).toBeNull();
    expect(inBrowser()).toContain('"kind":"vote"');
    expect(store.get(authDialogOpenAtom)).toBe(true);
  });

  it("stays in this tab for somebody signed in, without a question", () => {
    const { result, store } = setup();
    act(() => result.current(vote));
    knowWho(true);
    expect(store.get(keptPortalActionAtom)).toEqual(vote);
    expect(inBrowser()).toBeNull();
    expect(store.get(authDialogOpenAtom)).toBe(false);
  });
});

it("tells no other tab what somebody signed in asks for", () => {
  setAuth({ isAuthenticated: true, isLoading: false });
  const { result, store } = setup();
  act(() => result.current(vote));
  expect(store.get(keptPortalActionAtom)).toEqual(vote);
  expect(inBrowser()).toBeNull();
});
