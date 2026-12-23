import { describe, expect, it, vi } from "vitest";
import { activeFilters } from "@/features/feedback/requests/filters/active-filters";
import { audienceCounts } from "@/features/feedback/requests/filters/audience-counts";
import type { RequestFilters } from "@/features/feedback/requests/filters/request-filters";
import { NO_FILTERS } from "@/features/feedback/requests/filters/request-filters";
import { teammate, visitor } from "@/features/feedback/testing/people";
import { row, STAGES, tag } from "@/features/feedback/testing/requests";

const NAMES = {
  ownerNames: new Map([["user-2", "Theo Martin"]]),
  stages: STAGES,
  tags: [tag("t1", "Reports")],
};

const pills = (change: Partial<RequestFilters>, update = vi.fn()) =>
  activeFilters({ ...NO_FILTERS, ...change }, NAMES, update);

describe("the pills over the list", () => {
  it("name each choice of the filter menu", () => {
    const labels = pills({
      owner: "user-2",
      stageIds: ["stage-planned"],
      tagIds: ["t1"],
    }).map(({ label }) => label);
    expect(labels).toEqual(["Planned", "Reports", "Owner: Theo Martin"]);
  });

  it("explain a choice that no longer exists", () => {
    const labels = pills({
      owner: "user-9",
      stageIds: ["gone"],
      tagIds: ["gone"],
    }).map(({ label }) => label);
    expect(labels).toEqual([
      "A stage that is gone",
      "A tag that is gone",
      "Owner: somebody who left",
    ]);
  });

  it("take off one choice and keep the others", () => {
    const update = vi.fn();
    const [first] = pills(
      { stageIds: ["stage-planned", "stage-open"] },
      update
    );
    first?.onRemove();
    expect(update).toHaveBeenCalledWith({ stageIds: ["stage-open"] });
  });

  it("are gone when nothing is filtered", () => {
    expect(pills({ query: "dark", sort: "newest" })).toEqual([]);
  });
});

describe("the counts in the people menu", () => {
  it("follow the search and the other filters", () => {
    const requests = [
      row("r1", { title: "Dark mode" }),
      row("r2", { author: visitor(), title: "Dark reports" }),
      row("r3", { author: teammate(), title: "Dark icons" }),
      row("r4", { description: "", title: "Export" }),
    ];
    expect(
      audienceCounts(requests, { ...NO_FILTERS, query: "dark" }, undefined)
    ).toEqual({ customers: 2, everyone: 3, pending: 0, private: 0, team: 1 });
  });
});
