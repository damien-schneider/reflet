/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { toId } from "@/lib/convex-helpers";
import { DroppableColumn } from "./droppable-column";
import { filteredOutStatusIds } from "./filtered-out-columns";
import type { RoadmapStatus } from "./roadmap-types";

vi.mock("@dnd-kit/core", () => ({
  useDroppable: () => ({ isOver: false, setNodeRef: vi.fn() }),
}));

vi.mock("./roadmap-column-header", () => ({
  RoadmapColumnHeader: ({ name }: { name: string }) => <h3>{name}</h3>,
}));

const column = (
  id: string,
  semanticStatus: RoadmapStatus["semanticStatus"]
): RoadmapStatus => ({
  _id: toId("organizationStatuses", id),
  color: "gray",
  name: id,
  semanticStatus,
});

const STATUSES = [
  column("backlog", "open"),
  column("doing", "in_progress"),
  column("done", "completed"),
  column("wontfix", "closed"),
];

afterEach(cleanup);

describe("roadmap columns under filters", () => {
  it("marks finished columns while completed feedback is hidden", () => {
    expect([
      ...filteredOutStatusIds(STATUSES, {
        hideCompleted: true,
        selectedStatusIds: [],
      }),
    ]).toEqual(["done", "wontfix"]);
    expect(
      filteredOutStatusIds(STATUSES, {
        hideCompleted: false,
        selectedStatusIds: [],
      }).size
    ).toBe(0);
  });

  it("keeps only the chosen columns when a status filter is set", () => {
    expect([
      ...filteredOutStatusIds(STATUSES, {
        hideCompleted: true,
        selectedStatusIds: ["done"],
      }),
    ]).toEqual(["backlog", "doing", "wontfix"]);
  });

  it("says a filtered-out column is hidden rather than empty", () => {
    render(
      <DroppableColumn
        isAdmin={false}
        isDragging={false}
        isFilteredOut
        items={[]}
        onDeleteClick={vi.fn()}
        onFeedbackClick={vi.fn()}
        status={STATUSES[2]}
      />
    );

    expect(screen.getByText("Hidden by filters")).toBeTruthy();
    expect(screen.queryByText("Nothing here yet")).toBeNull();
  });
});
