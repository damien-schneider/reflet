import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BoardDnd } from "@/features/roadmap/components/board/board-dnd";
import { RoadmapBoard } from "@/features/roadmap/components/board/roadmap-board";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import type { BoardRequest } from "@/features/roadmap/lib/board";
import { buildLanes } from "@/features/roadmap/lib/board";
import type { BoardFilters } from "@/features/roadmap/lib/board-filters";
import { NO_FILTERS } from "@/features/roadmap/lib/board-filters";
import {
  makeBoard,
  makeRequest,
} from "@/features/roadmap/lib/testing/board-fixtures";
import { toId } from "@/lib/convex-helpers";

const { removeStage } = vi.hoisted(() => ({ removeStage: vi.fn() }));

vi.mock("convex/react", () => ({
  useMutation: () => removeStage,
  useQuery: () => undefined,
}));

class NoResizes implements ResizeObserver {
  disconnect() {}
  observe() {}
  unobserve() {}
}

vi.stubGlobal("ResizeObserver", NoResizes);
Element.prototype.scrollIntoView = vi.fn();

const move = vi.fn();
const board = makeBoard();

interface Setup {
  access?: Partial<BoardAccess>;
  filters?: Partial<BoardFilters>;
  requests?: readonly BoardRequest[];
}

const renderBoard = ({ access, filters, requests }: Setup = {}) => {
  const cards = requests ?? board.requests;
  const lanes = buildLanes(board.stages, cards, { ...NO_FILTERS, ...filters });
  render(
    <Provider store={createStore()}>
      <BoardDnd allRequests={cards} lanes={lanes} move={move}>
        <RoadmapBoard
          access={{
            canManageStages: true,
            canMove: true,
            move,
            organizationId: toId("organizations", "org"),
            requestHref: (id) => `/requests/${id}`,
            stages: lanes.map(({ stage }) => stage),
            ...access,
          }}
          lanes={lanes}
          viewportRef={{ current: null }}
        />
      </BoardDnd>
    </Provider>
  );
  return userEvent.setup();
};

const lane = (name: string) => screen.getByRole("region", { name });

afterEach(() => {
  vi.clearAllMocks();
});

describe("the board", () => {
  it("is a region of columns in the order of the lifecycle", () => {
    renderBoard();
    const columns = within(
      screen.getByRole("region", { name: "Roadmap columns" })
    );
    expect(
      columns
        .getAllByRole("heading", { level: 2 })
        .map((head) => head.textContent)
    ).toEqual(["Backlog", "Planned", "Done"]);
    expect(within(lane("Backlog")).getAllByRole("article")).toHaveLength(3);
    expect(lane("Planned")).toHaveTextContent("Nothing in Planned yet.");
  });

  it("says what the filters hide instead of calling a stage empty", () => {
    renderBoard({ filters: { search: "a" } });
    expect(lane("Done")).toHaveTextContent("1 hidden by your filters.");
  });

  it("marks what customers do not see and drops the votes there", () => {
    renderBoard({
      requests: [makeRequest("a", board.backlog, { isInternal: true })],
    });
    expect(lane("Backlog")).toHaveTextContent("Team only");
    expect(lane("Backlog")).not.toHaveTextContent("0");
  });

  it("opens a request from anywhere on its card", () => {
    renderBoard();
    expect(screen.getByRole("link", { name: "a" })).toHaveAttribute(
      "href",
      "/requests/a"
    );
  });
});

describe("moving a card without a mouse", () => {
  it("lists the stages behind the button of the card", async () => {
    const user = renderBoard();
    await user.click(screen.getByRole("button", { name: "Move a" }));
    await user.click(await screen.findByRole("option", { name: "Done" }));
    expect(move).toHaveBeenCalledWith(expect.objectContaining({ title: "a" }), {
      stage: board.done,
    });
  });

  it("opens the same list with M", async () => {
    const user = renderBoard();
    screen.getByRole("link", { name: "b" }).focus();
    await user.keyboard("m");
    expect(
      await screen.findByRole("option", { name: "Planned" })
    ).toBeVisible();
  });

  it("sends it to a stage with its number, and one lane over with Shift", async () => {
    const user = renderBoard();
    screen.getByRole("link", { name: "a" }).focus();
    await user.keyboard("3");
    expect(move.mock.lastCall?.[1]).toEqual({ stage: board.done });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(move.mock.lastCall?.[1]).toEqual({ stage: board.planned });
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(move.mock.lastCall?.[1]).toEqual({
      afterId: "b",
      stage: board.backlog,
    });
  });

  it("walks from card to card with the arrows", async () => {
    const user = renderBoard();
    screen.getByRole("link", { name: "a" }).focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("link", { name: "b" })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("link", { name: "d" })).toHaveFocus();
    expect(move).not.toHaveBeenCalled();
  });
});

describe("who may do what", () => {
  it("leaves the stages to admins", () => {
    renderBoard({ access: { canManageStages: false } });
    expect(
      screen.queryByRole("button", { name: "Change the Backlog stage" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Add stage" })).toBeNull();
    expect(screen.getByRole("button", { name: "Move a" })).toBeVisible();
  });

  it("only looks around for somebody who cannot move", async () => {
    const user = renderBoard({
      access: { canManageStages: false, canMove: false },
    });
    expect(screen.queryByRole("button", { name: "Move a" })).toBeNull();
    screen.getByRole("link", { name: "a" }).focus();
    await user.keyboard("3{Shift>}{ArrowRight}{/Shift}");
    expect(move).not.toHaveBeenCalled();
  });
});

describe("deleting a stage", () => {
  it("moves its requests to the closest stage, or the one you pick", async () => {
    const user = renderBoard();
    await user.click(
      screen.getByRole("button", { name: "Change the Backlog stage" })
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Delete stage…" })
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Its 3 requests move to the stage");
    await user.click(
      within(dialog).getByRole("button", { name: "Delete stage" })
    );
    expect(removeStage).toHaveBeenCalledWith({
      id: "Backlog",
      moveToStatusId: "Planned",
    });
  });
});
