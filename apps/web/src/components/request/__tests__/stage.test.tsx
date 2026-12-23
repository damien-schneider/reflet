import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { StageMenu } from "@/components/request/stage/stage-menu";
import { StageTrack } from "@/components/request/stage/stage-track";
import type { StageStatus, WorkspaceStage } from "@/lib/stage";
import { pretendLayout } from "@/testing/fake-layout";

const stage = (
  name: string,
  order: number,
  semanticStatus: StageStatus
): WorkspaceStage => ({ _id: name, name, order, semanticStatus });

const STAGES = [
  stage("Ideas", 0, "open"),
  stage("Planned", 1, "planned"),
  stage("Building", 2, "in_progress"),
  stage("Shipped", 3, "completed"),
  stage("Won’t do", 4, "closed"),
];

beforeAll(pretendLayout);

describe("StageGlyph", () => {
  it("fills as many segments as the phase and names the stage", () => {
    const { container } = render(<StageGlyph status="in_progress" />);
    expect(container.querySelector("[data-phase='3']")).not.toBeNull();
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });

  it("keeps the workspace’s own name when only the mark shows", () => {
    render(
      <StageGlyph label="In the oven" showLabel={false} status="planned" />
    );
    expect(screen.getByText("In the oven")).toHaveClass("sr-only");
  });
});

describe("StageIcon", () => {
  it("has a name, also when only the mark shows", () => {
    render(<StageIcon showLabel={false} status="completed" />);
    expect(screen.getByText("Shipped")).toBeInTheDocument();
  });

  it("is silent beside the name of the stage", () => {
    const { container } = render(<StageIcon label={null} status="completed" />);
    expect(container).toHaveTextContent("");
    expect(container.querySelector("svg")).not.toBeNull();
  });
});

describe("StageTrack", () => {
  it("counts the position and offers the next stage", async () => {
    const onMove = vi.fn();
    render(
      <StageTrack
        currentId="Planned"
        footnote="In January 4.2"
        onMove={onMove}
        stages={STAGES}
      />
    );
    expect(screen.getByText("2 of 4")).toBeInTheDocument();
    expect(screen.getByText("In January 4.2")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Move to Building" })
    );
    expect(onMove).toHaveBeenCalledWith(STAGES[2]);
  });

  it("reads as text for people who may not move the request", () => {
    render(<StageTrack currentId="Planned" stages={STAGES} />);
    expect(screen.getByText("Planned")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers to reopen a closed request", () => {
    render(
      <StageTrack currentId="Won’t do" onMove={vi.fn()} stages={STAGES} />
    );
    expect(screen.getByRole("button", { name: "Reopen" })).not.toHaveAttribute(
      "aria-disabled",
      "true"
    );
    expect(screen.queryByText(/ of /)).toBeNull();
  });

  it("does not move twice while a move is on its way", async () => {
    const onMove = vi.fn();
    render(
      <StageTrack
        currentId="Planned"
        isPending
        onMove={onMove}
        stages={STAGES}
      />
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Move to Building" })
    );
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("StageMenu", () => {
  const renderMenu = () => {
    const onMove = vi.fn();
    render(
      <StageTrack
        audienceFor={({ name }) => `Sofia hears about ${name}.`}
        currentId="Planned"
        onMove={onMove}
        stages={STAGES}
      />
    );
    return onMove;
  };

  it("opens on S, groups the stages and marks the current one", async () => {
    renderMenu();
    fireEvent.keyDown(document.body, { code: "KeyS", key: "s" });
    const menu = await screen.findByRole("dialog", { name: "Move to a stage" });
    expect(within(menu).getAllByRole("option")).toHaveLength(STAGES.length);
    expect(
      within(menu).getByRole("option", { name: /Planned.*Current stage/ })
    ).toBeInTheDocument();
    expect(within(menu).getByText("Not started")).toBeInTheDocument();
  });

  it("leaves the focus on its button after S, not on the first link", async () => {
    render(
      <main tabIndex={-1}>
        <a href="/requests">Back to all requests</a>
        <StageTrack currentId="Planned" onMove={vi.fn()} stages={STAGES} />
      </main>
    );
    act(() => screen.getByRole("main").focus());
    await userEvent.keyboard("s");
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "Find a stage" })
      ).toHaveFocus()
    );
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(
      screen.getByRole("button", { name: "Stage: Planned" })
    ).toHaveFocus();
  });

  it("finds a stage by name, says who hears about it, and picks it", async () => {
    const onMove = renderMenu();
    await userEvent.click(
      screen.getByRole("button", { name: "Stage: Planned" })
    );
    await userEvent.type(
      await screen.findByRole("combobox", { name: "Find a stage" }),
      "ship"
    );
    expect(screen.getAllByRole("option")).toHaveLength(1);
    expect(screen.getByText("Sofia hears about Shipped.")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(onMove).toHaveBeenCalledWith(STAGES[3]);
  });

  it("closes without moving when the current stage is picked", async () => {
    const onMove = renderMenu();
    await userEvent.click(
      screen.getByRole("button", { name: "Stage: Planned" })
    );
    await userEvent.click(
      await screen.findByRole("option", { name: /Planned/ })
    );
    expect(onMove).not.toHaveBeenCalled();
  });

  it("can be opened from outside, for a row that changes with a key", async () => {
    const onOpenChange = vi.fn();
    render(
      <StageMenu
        currentId="Planned"
        onOpenChange={onOpenChange}
        onSelect={vi.fn()}
        open
        stages={STAGES}
      >
        <button type="button">Stage</button>
      </StageMenu>
    );
    await userEvent.click(
      await screen.findByRole("option", { name: /Building/ })
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
