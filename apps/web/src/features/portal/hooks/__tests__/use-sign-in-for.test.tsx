import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSignInFor } from "@/features/portal/hooks/use-sign-in-for";
import { authDialogOpenAtom } from "@/store/auth";
import type { PortalAction } from "@/store/portal";
import { waitingPortalActionAtom } from "@/store/portal";

const auth = vi.hoisted(() => ({ isAuthenticated: false, isLoading: true }));

vi.mock("convex/react", () => ({ useConvexAuth: () => ({ ...auth }) }));

const vote: PortalAction = {
  feedbackId: "idea_1" as Id<"feedback">,
  kind: "vote",
};

const setup = () => {
  const store = createStore();
  const view = renderHook(() => useSignInFor(), {
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
  const knowWho = (isAuthenticated: boolean) => {
    Object.assign(auth, { isAuthenticated, isLoading: false });
    view.rerender();
  };
  return { ...view, knowWho, store };
};

beforeEach(() => {
  window.sessionStorage.clear();
  Object.assign(auth, { isAuthenticated: false, isLoading: true });
});

describe("a tap before we know who it is", () => {
  it("is kept, then asks a visitor in", () => {
    const { knowWho, result, store } = setup();
    act(() => result.current.signInFor(vote));
    expect(result.current.isKept).toBe(true);
    expect(store.get(waitingPortalActionAtom)).toBeNull();

    knowWho(false);
    expect(result.current.isKept).toBe(false);
    expect(store.get(waitingPortalActionAtom)).toEqual(vote);
    expect(store.get(authDialogOpenAtom)).toBe(true);
  });

  it("is finished without a question for somebody signed in", () => {
    const { knowWho, result, store } = setup();
    act(() => result.current.signInFor(vote));
    knowWho(true);
    expect(store.get(waitingPortalActionAtom)).toEqual(vote);
    expect(store.get(authDialogOpenAtom)).toBe(false);
  });
});
