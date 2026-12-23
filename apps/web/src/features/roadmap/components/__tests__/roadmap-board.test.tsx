import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConvexError } from "convex/values";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BoardDnd } from "@/features/roadmap/components/board/board-dnd";
import { RoadmapBoard } from "@/features/roadmap/components/board/roadmap-board";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import type { BoardRequest, BoardStage } from "@/features/roadmap/lib/board";
import { buildLanes } from "@/features/roadmap/lib/board";
import type { BoardFilters } from "@/features/roadmap/lib/board-filters";
import { NO_FILTERS } from "@/features/roadmap/lib/board-filters";
import {
  makeBoard,
  makeRequest,
} from "@/features/roadmap/lib/testing/board-fixtures";
import { toId } from "@/lib/convex-helpers";
import { refuse, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const move = vi.fn();
const board = makeBoard();

interface Setup {
  access?: Partial<BoardAccess>;
  filters?: Partial<BoardFilters>;
  requests?: readonly BoardRequest[];
  stages?: readonly BoardStage[];
}

const page = ({ access, filters, requests, stages }: Setup = {}) => {
  const cards = requests ?? board.requests;
  const lanes = buildLanes(stages ?? board.stages, cards, {
    ...NO_FILTERS,
    ...filters,
  });
  return (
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
};

const renderBoard = (setup?: Setup) => {
  render(page(setup));
  return userEvent.setup();
};

const lane = (name: string) => screen.getByRole("region", { name });

beforeEach(() => {
  resetConvex();
  pretendLayout();
  move.mockClear();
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
    ).toEqual(["Backlog", "Planned", "Shipped"]);
    expect(within(lane("Backlog")).getAllByRole("article")).toHaveLength(3);
    expect(lane("Planned")).toHaveTextContent("Nothing in Planned yet.");
  });

  it("says what the filters hide instead of calling a stage empty", () => {
    renderBoard({ filters: { search: "a" } });
    expect(lane("Shipped")).toHaveTextContent("1 hidden by your filters.");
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

describe("adding a request to a lane", () => {
  it("starts at the plus and comes back to it", async () => {
    const user = renderBoard();
    const add = screen.getByRole("button", {
      name: "Add a request to Planned",
    });
    await user.click(add);
    expect(
      screen.getByRole("textbox", { name: "What do people need?" })
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("form", { name: "New request in Planned" })
    ).not.toBeInTheDocument();
    expect(add).toHaveFocus();
  });
});

describe("moving a card without a mouse", () => {
  it("lists the stages behind the button of the card", async () => {
    const user = renderBoard();
    await user.click(screen.getByRole("button", { name: "Move a" }));
    await user.click(await screen.findByRole("option", { name: "Shipped" }));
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

describe("changing a stage", () => {
  const openForm = async (item: string) => {
    const { rerender } = render(page());
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Change the Planned stage" })
    );
    await user.click(await screen.findByRole("menuitem", { name: item }));
    const field = await screen.findByRole("textbox", { name: "Name" });
    await user.type(field, " soon");
    return {
      field,
      teammateDeletes: () =>
        rerender(page({ stages: [board.backlog, board.done] })),
      user,
    };
  };

  it("keeps what is typed when a teammate deletes the stage", async () => {
    const { field, teammateDeletes, user } = await openForm(
      "Rename or change phase"
    );
    refuse(
      api.organizations.status_mutations.update,
      new ConvexError("This stage no longer exists.")
    );
    teammateDeletes();
    expect(field).toHaveValue("Planned soon");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("This stage no longer exists.")
    ).toBeVisible();
    expect(field).toHaveValue("Planned soon");
  });

  it("still adds a stage when the one before it is deleted", async () => {
    const { teammateDeletes, user } = await openForm("Add a stage after");
    teammateDeletes();
    await user.click(screen.getByRole("button", { name: "Add stage" }));
    expect(sentTo(api.organizations.status_mutations.create)).toEqual([
      expect.objectContaining({ name: "soon", semanticStatus: "planned" }),
    ]);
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
    expect(sentTo(api.organizations.status_mutations.remove)).toEqual([
      { id: "Backlog", moveToStatusId: "Planned" },
    ]);
  });
});
