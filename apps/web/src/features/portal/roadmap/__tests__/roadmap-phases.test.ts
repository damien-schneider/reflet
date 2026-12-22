import { describe, expect, it } from "vitest";
import type { Roadmap } from "@/features/portal/roadmap/roadmap-phases";
import {
  openingPhase,
  phaseIn,
  toPhases,
} from "@/features/portal/roadmap/roadmap-phases";

interface Lane {
  items?: { _id: string; shippedAt?: number }[];
  name: string;
  semanticStatus: string;
  total?: number;
}

const roadmap = (...lanes: Lane[]) =>
  ({
    inReview: { items: [], total: 0 },
    lanes: lanes.map(({ items = [], name, semanticStatus, total }) => ({
      items,
      stage: { _id: name, name, semanticStatus },
      total: total ?? items.length,
    })),
  }) as unknown as Roadmap;

const laneOf = (data: Roadmap, phase: string) =>
  toPhases(data).find((lane) => lane.phase === phase);

describe("toPhases", () => {
  it("keeps the team's own word for its only stage in a phase", () => {
    const data = roadmap({ name: "Next up", semanticStatus: "planned" });
    expect(laneOf(data, "planned")?.label).toBe("Next up");
  });

  it("folds several stages into one, the furthest along first", () => {
    const data = roadmap(
      { items: [{ _id: "a" }], name: "Design", semanticStatus: "in_progress" },
      {
        items: [{ _id: "b" }],
        name: "Beta",
        semanticStatus: "in_progress",
        total: 4,
      }
    );
    const lane = laneOf(data, "in_progress");
    expect(lane?.label).toBe("In progress");
    expect(lane?.total).toBe(5);
    expect(
      lane?.ideas.map(({ idea, stageName }) => [idea._id, stageName])
    ).toEqual([
      ["b", "Beta"],
      ["a", "Design"],
    ]);
  });

  it("shows what shipped last first", () => {
    const data = roadmap({
      items: [
        { _id: "old", shippedAt: 1 },
        { _id: "new", shippedAt: 9 },
        { _id: "undated" },
      ],
      name: "Shipped",
      semanticStatus: "completed",
    });
    expect(
      laneOf(data, "completed")?.ideas.map(({ idea }) => idea._id)
    ).toEqual(["new", "old", "undated"]);
  });
});

describe("the phase a phone opens on", () => {
  it("is what is being built, else what comes next", () => {
    const planned = {
      items: [{ _id: "a" }],
      name: "Planned",
      semanticStatus: "planned",
    };
    const building = {
      items: [{ _id: "b" }],
      name: "Now",
      semanticStatus: "in_progress",
    };
    expect(openingPhase(toPhases(roadmap(planned, building)))).toBe(
      "in_progress"
    );
    expect(openingPhase(toPhases(roadmap(planned)))).toBe("planned");
    expect(openingPhase(toPhases(roadmap()))).toBe("planned");
  });

  it("follows the address when it names one", () => {
    expect(phaseIn("completed")).toBe("completed");
    expect(phaseIn("someday")).toBeNull();
    expect(phaseIn(null)).toBeNull();
  });
});
