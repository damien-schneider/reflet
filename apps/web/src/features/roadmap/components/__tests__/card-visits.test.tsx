import { act, fireEvent, render, screen } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BoardDnd } from "@/features/roadmap/components/board/board-dnd";
import { RoadmapBoard } from "@/features/roadmap/components/board/roadmap-board";
import type { BoardRequest } from "@/features/roadmap/lib/board";
import { buildLanes } from "@/features/roadmap/lib/board";
import { NO_FILTERS } from "@/features/roadmap/lib/board-filters";
import {
  makeBoard,
  makeRequest,
} from "@/features/roadmap/lib/testing/board-fixtures";
import { toId } from "@/lib/convex-helpers";
import { listVisitAtom } from "@/store/requests";
import { resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const FILTERED = "/dashboard/acme/roadmap?owner=me";
const board = makeBoard();
const cards = [
  ...board.requests,
  makeRequest("e", board.planned),
  makeRequest("f", board.planned),
];

const showBoard = (requests: readonly BoardRequest[] = cards) => {
  const lanes = buildLanes(board.stages, requests, NO_FILTERS);
  return render(
    <Provider store={store}>
      <main tabIndex={-1}>
        <BoardDnd allRequests={requests} lanes={lanes} move={vi.fn()}>
          <RoadmapBoard
            access={{
              canManageStages: true,
              canMove: true,
              move: vi.fn(),
              organizationId: toId("organizations", "org"),
              requestHref: (id) => `/dashboard/acme/feedback/${id}`,
              stages: lanes.map(({ stage }) => stage),
            }}
            lanes={lanes}
            viewportRef={{ current: null }}
          />
        </BoardDnd>
      </main>
    </Provider>
  );
};

let store = createStore();

const cardLink = (name: string) => screen.getByRole("link", { name });

const viewportOf = (stage: string) => {
  const viewport = screen
    .getByRole("region", { name: stage })
    .querySelector("[data-scroll-area-viewport]");
  if (!viewport) {
    throw new Error(`${stage} does not scroll`);
  }
  return viewport;
};

/** The page of the request is another one, so the board is gone meanwhile. */
const openCard = (name: string) => {
  const link = cardLink(name);
  link.addEventListener("click", (event) => event.preventDefault());
  fireEvent.click(link);
};

beforeEach(() => {
  resetConvex();
  pretendLayout();
  window.sessionStorage.clear();
  store = createStore();
  visit(FILTERED);
});

describe("a card that is opened", () => {
  it("keeps the address of the board and the order of its column", () => {
    showBoard();
    openCard("b");
    expect(store.get(listVisitAtom).board).toMatchObject({
      href: FILTERED,
      openedId: "b",
      order: ["a", "b", "c"],
    });
  });

  it("leaves the visit of the list alone", () => {
    const left = {
      href: "/dashboard/acme?q=slack",
      openedId: null,
      order: [toId("feedback", "z")],
    };
    showBoard();
    act(() => store.set(listVisitAtom, left));
    openCard("b");
    expect(store.get(listVisitAtom)).toMatchObject(left);
  });
});

describe("the way back to a card", () => {
  it("has the focus on it and every column where it was", () => {
    const { unmount } = showBoard();
    viewportOf("Backlog").scrollTop = 240;
    viewportOf("Planned").scrollTop = 80;
    openCard("b");
    unmount();

    showBoard();
    expect(cardLink("b")).toHaveFocus();
    expect(viewportOf("Backlog").scrollTop).toBe(240);
    expect(viewportOf("Planned").scrollTop).toBe(80);
  });

  it("counts once", () => {
    const first = showBoard();
    viewportOf("Backlog").scrollTop = 240;
    openCard("b");
    first.unmount();
    showBoard().unmount();

    showBoard();
    expect(cardLink("b")).not.toHaveFocus();
    expect(viewportOf("Backlog").scrollTop).toBe(0);
  });

  it("follows a card that changed its stage meanwhile", () => {
    const { unmount } = showBoard();
    openCard("b");
    unmount();
    showBoard([
      ...cards.filter(({ title }) => title !== "b"),
      makeRequest("b", board.done),
    ]);
    expect(cardLink("b")).toHaveFocus();
  });

  it.each([
    ["the card that took its place", "b", "c"],
    ["the card before when it was the last", "c", "b"],
  ])("goes to %s when it is gone", (_case, gone, next) => {
    const { unmount } = showBoard();
    openCard(gone);
    unmount();
    showBoard(cards.filter(({ title }) => title !== gone));
    expect(cardLink(next)).toHaveFocus();
  });

  it("shows as many cards as it takes in a long column", () => {
    const many = Array.from({ length: 50 }, (_, index) =>
      makeRequest(`card ${index}`, board.backlog, { voteCount: 100 - index })
    );
    const { unmount } = showBoard(many);
    fireEvent.click(screen.getByRole("button", { name: /^Show/ }));
    openCard("card 25");
    unmount();
    showBoard(many);
    expect(cardLink("card 25")).toHaveFocus();
    expect(screen.queryByRole("link", { name: "card 40" })).toBeNull();
  });

  it("does not take the focus from somebody who is busy", () => {
    const { unmount } = showBoard();
    openCard("b");
    unmount();
    render(<input aria-label="Search everywhere" />);
    act(() => screen.getByRole("textbox").focus());
    showBoard();
    expect(screen.getByRole("textbox")).toHaveFocus();
  });
});
