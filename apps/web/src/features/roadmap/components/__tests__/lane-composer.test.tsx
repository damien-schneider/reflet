import { api } from "@reflet/backend/convex/_generated/api";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { card } from "@/features/feedback/testing/requests";
import { LaneComposer } from "@/features/roadmap/components/lane/lane-composer";
import { makeBoard } from "@/features/roadmap/lib/testing/board-fixtures";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const CREATE = api.feedback.mutations.create;
const { backlog, planned, stages } = makeBoard();

const showComposer = () => {
  const move = vi.fn();
  const onClose = vi.fn();
  render(
    <Provider store={createStore()}>
      <LaneComposer
        access={{
          canManageStages: true,
          canMove: true,
          move,
          organizationId: toId("organizations", "org"),
          requestHref: (id) => `/requests/${id}`,
          stages,
        }}
        onClose={onClose}
        stage={planned}
      />
    </Provider>
  );
  return { move, onClose };
};

const title = () =>
  screen.getByRole("textbox", { name: "What do people need?" });

beforeEach(() => {
  resetConvex();
  answer(CREATE, toId("feedback", "new-one"));
  window.sessionStorage.clear();
});

describe("writing requests down in a lane", () => {
  it("adds several in a row, for the same eyes", async () => {
    const { onClose } = showComposer();
    await userEvent.click(screen.getByRole("switch", { name: "Team only" }));
    await userEvent.type(title(), "Dark mode{Enter}");
    expect(title()).toHaveValue("");
    await userEvent.type(title(), "Print a report{Enter}");
    expect(sentTo(CREATE)).toEqual(
      ["Dark mode", "Print a report"].map((words) =>
        expect.objectContaining({
          isInternal: true,
          organizationStatusId: planned._id,
          title: words,
        })
      )
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("keeps what somebody changes for the next one while it saves", async () => {
    const finish = answerLater(CREATE);
    showComposer();
    await userEvent.type(title(), "Dark mode{Enter}");
    const teamOnly = screen.getByRole("switch", { name: "Team only" });
    await userEvent.click(teamOnly);
    await userEvent.clear(title());
    await userEvent.type(title(), "Drop the Acme deal");
    await finish(toId("feedback", "new-one"));
    expect(teamOnly).toBeChecked();
    expect(title()).toHaveValue("Drop the Acme deal");

    answer(CREATE, toId("feedback", "another-one"));
    await userEvent.type(title(), "{Enter}");
    expect(sentTo(CREATE)).toEqual([
      expect.objectContaining({ isInternal: undefined, title: "Dark mode" }),
      expect.objectContaining({
        isInternal: true,
        title: "Drop the Acme deal",
      }),
    ]);
    expect(title()).toHaveValue("");
  });

  it("asks for words before it sends", async () => {
    showComposer();
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(title()).toHaveAccessibleDescription(
      "Say in a few words what people need."
    );
    expect(sentTo(CREATE)).toEqual([]);
  });

  it("keeps the words when it is closed", async () => {
    const { onClose } = showComposer();
    await userEvent.type(title(), "Dark mode{Escape}");
    expect(onClose).toHaveBeenCalled();
    cleanup();
    showComposer();
    expect(title()).toHaveValue("Dark mode");
  });

  it("moves the one that is there already", async () => {
    const night = card("night", {
      organizationStatus: backlog,
      title: "Night mode in reports",
    });
    answer(api.duplicates.compare.search, [
      night,
      card("here", { organizationStatus: planned, title: "Night shifts" }),
    ]);
    const { move, onClose } = showComposer();
    await userEvent.type(title(), "A mode for the night");
    const moveHere = await screen.findByRole("button", {
      name: "Move Night mode in reports to Planned",
    });
    expect(screen.getByText("Here already")).toBeInTheDocument();
    await userEvent.click(moveHere);
    expect(move).toHaveBeenCalledWith(night, { stage: planned });
    expect(onClose).toHaveBeenCalled();
  });
});
