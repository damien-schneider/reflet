import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  openMenu,
  openRequest,
} from "@/features/feedback/request/__tests__/open-request";
import { RequestPage } from "@/features/feedback/request/request-page";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { toId } from "@/lib/convex-helpers";
import type { LeftBoard } from "@/store/requests";
import { listVisitAtom } from "@/store/requests";
import { answer, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const LIST = "/dashboard/acme?q=slack";
const ROADMAP = "/dashboard/acme/roadmap?owner=me";

const id = (name: string) => toId("feedback", name);

const board = (change: Partial<LeftBoard> = {}): LeftBoard => ({
  href: ROADMAP,
  openedId: id("dark"),
  order: [id("first"), id("dark"), id("last")],
  seenIds: [id("dark")],
  tops: {},
  ...change,
});

/** The list was filtered, then the board opened this request or another one. */
const cameFrom = (left?: LeftBoard) => {
  const store = openRequest();
  act(() =>
    store.set(listVisitAtom, {
      board: left,
      href: LIST,
      openedId: null,
      order: [id("dark"), id("other")],
    })
  );
  return store;
};

const hrefOf = (name: string) =>
  screen.getByRole("link", { name }).getAttribute("href");

beforeAll(pretendLayout);

beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme/feedback/dark");
});

describe("a request that was opened from the roadmap", () => {
  it("leads back there with the arrow, the crumb and Escape", async () => {
    cameFrom(board());
    expect(hrefOf("Back to Roadmap")).toBe(ROADMAP);
    expect(hrefOf("Roadmap")).toBe(ROADMAP);
    expect(screen.queryByRole("link", { name: /All requests/ })).toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(currentAddress()).toBe(ROADMAP);
  });

  it("walks the cards of the column with J and K", async () => {
    const store = cameFrom(board());
    expect(screen.getByText("2 of 3")).toBeInTheDocument();
    await userEvent.keyboard("j");
    expect(router.replace).toHaveBeenLastCalledWith(
      "/dashboard/acme/feedback/last"
    );
    expect(store.get(listVisitAtom).board).toMatchObject({
      openedId: "last",
      seenIds: ["dark", "last"],
    });
    await userEvent.keyboard("k");
    expect(router.replace).toHaveBeenLastCalledWith(
      "/dashboard/acme/feedback/first"
    );
  });

  it("goes back there after it went to the trash", async () => {
    cameFrom(board());
    answer(api.feedback.actions.remove, true);
    const menu = await openMenu();
    await userEvent.click(
      menu.getByRole("menuitem", { name: "Move to the trash" })
    );
    await vi.waitFor(() => expect(currentAddress()).toBe(ROADMAP));
  });

  it("says so while it loads", () => {
    answerWorkspace();
    const store = createStore();
    store.set(listVisitAtom, {
      board: board(),
      href: null,
      openedId: null,
      order: [],
    });
    render(
      <Provider store={store}>
        <RequestPage requestParam="dark" slug="acme" />
      </Provider>
    );
    expect(hrefOf("Roadmap")).toBe(ROADMAP);
  });
});

describe("a request that was not", () => {
  it.each([
    ["nobody was on the roadmap", undefined],
    [
      "the roadmap opened another one",
      board({ openedId: id("last"), seenIds: [id("last")] }),
    ],
  ])("leads to the list as it was left when %s", async (_case, left) => {
    const store = cameFrom(left);
    expect(hrefOf("All requests")).toBe(LIST);
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
    await userEvent.keyboard("j");
    expect(store.get(listVisitAtom)).toEqual({
      href: LIST,
      openedId: "other",
      order: ["dark", "other"],
    });
  });
});
