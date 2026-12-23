import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequestsSubpage } from "@/features/feedback/workspace/requests-subpage";
import { useListHref } from "@/features/feedback/workspace/use-list-href";
import { listVisitAtom } from "@/store/requests";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const leftListAt = (href: string | null) => {
  const store = createStore();
  store.sub(listVisitAtom, () => undefined);
  store.set(listVisitAtom, { href, openedId: null, order: [] });
  return store;
};

beforeEach(() => window.sessionStorage.clear());

describe("the way back to all requests", () => {
  it.each([
    ["nobody came from it", null, "/dashboard/acme"],
    ["it had a search", "/dashboard/acme?q=slack", "/dashboard/acme?q=slack"],
    [
      "it was of another workspace",
      "/dashboard/halcyon?q=x",
      "/dashboard/acme",
    ],
    ["the other name starts the same", "/dashboard/acme-2", "/dashboard/acme"],
  ])("is right when %s", (_case, left, expected) => {
    const store = leftListAt(left);
    const { result } = renderHook(() => useListHref("acme"), {
      wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
    });
    expect(result.current).toBe(expected);
  });

  it("stays in the workspace from the pages next to it", async () => {
    visit("/dashboard/halcyon/trash");
    const store = leftListAt("/dashboard/acme?q=slack");
    render(
      <Provider store={store}>
        <RequestsSubpage crumb="Trash" slug="halcyon" title="Trash">
          <p>Nothing here</p>
        </RequestsSubpage>
      </Provider>
    );
    for (const link of screen.getAllByRole("link", { name: /All requests/ })) {
      expect(link).toHaveAttribute("href", "/dashboard/halcyon");
    }
    await act(() => userEvent.keyboard("{Escape}"));
    expect(currentAddress()).toBe("/dashboard/halcyon");
  });
});
