import type { Active, Over } from "@dnd-kit/core";
import { describe, expect, it } from "vitest";
import { createAnnouncements } from "@/features/roadmap/lib/drag/board-announcements";
import { mapZoneId } from "@/features/roadmap/lib/drag/drop-zones";
import { makeBoard } from "@/features/roadmap/lib/testing/board-fixtures";

const { requests, stages } = makeBoard();
const announcements = createAnnouncements(requests, stages);

const rect = { bottom: 0, height: 0, left: 0, right: 0, top: 0, width: 0 };
const active: Active = {
  data: { current: undefined },
  id: "a",
  rect: { current: { initial: null, translated: null } },
};
const overOf = (id: string): Over => ({
  data: { current: undefined },
  disabled: false,
  id,
  rect,
});

describe("what a screen reader hears during a drag", () => {
  it("names the request and the stages", () => {
    expect(announcements.onDragStart({ active })).toBe(
      "Picked up a. Dragging."
    );
    expect(announcements.onDragOver({ active, over: overOf("Planned") })).toBe(
      "Over Planned column"
    );
    expect(announcements.onDragEnd({ active, over: overOf("Planned") })).toBe(
      "Dropped a in Planned"
    );
  });

  it("knows the stage map above the board", () => {
    expect(
      announcements.onDragEnd({ active, over: overOf(mapZoneId("Shipped")) })
    ).toBe("Dropped a in Shipped");
  });

  it("says when nothing happened", () => {
    expect(announcements.onDragEnd({ active, over: null })).toBe(
      "Drag canceled"
    );
    expect(announcements.onDragCancel({ active, over: null })).toBe(
      "Drag canceled"
    );
  });
});
