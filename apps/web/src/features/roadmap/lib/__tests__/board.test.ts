import { describe, expect, it } from "vitest";
import { buildLanes } from "@/features/roadmap/lib/board";
import {
  ALL,
  isFiltered,
  NO_FILTERS,
  NOBODY,
  ownerOptions,
} from "@/features/roadmap/lib/board-filters";
import {
  makeBoard,
  makeRequest,
} from "@/features/roadmap/lib/testing/board-fixtures";

const theo = {
  email: "theo@acme.com",
  id: "theo",
  image: null,
  name: "Theo Martin",
};

const titles = (lanes: ReturnType<typeof buildLanes>) =>
  lanes.map((lane) => lane.requests.map(({ title }) => title).join());

describe("buildLanes", () => {
  it("puts the stages in the order of the lifecycle, empty ones included", () => {
    const { requests, stages } = makeBoard();
    const lanes = buildLanes(stages, requests, NO_FILTERS);

    expect(lanes.map(({ stage }) => stage.name)).toEqual([
      "Backlog",
      "Planned",
      "Shipped",
    ]);
    expect(titles(lanes)).toEqual(["a,b,c", "", "d"]);
  });

  it("shows the most voted first, and a card placed by hand where it was put", () => {
    const { backlog, stages } = makeBoard();
    const requests = [
      makeRequest("few", backlog, { voteCount: 1 }),
      makeRequest("many", backlog, { voteCount: 90 }),
      makeRequest("placed", backlog, { roadmapOrder: -10, voteCount: 0 }),
    ];

    expect(titles(buildLanes(stages, requests, NO_FILTERS))[0]).toBe(
      "placed,many,few"
    );
  });

  it("counts what the filters hide, so an empty lane can say why", () => {
    const { requests, stages } = makeBoard();
    const [backlog] = buildLanes(stages, requests, {
      ...NO_FILTERS,
      search: " A ",
    });

    expect(backlog?.requests.map(({ title }) => title)).toEqual(["a"]);
    expect(backlog?.hiddenCount).toBe(2);
  });

  it("leaves out a request without a stage", () => {
    const { backlog, stages } = makeBoard();
    const request = makeRequest("lost", backlog, {
      organizationStatusId: undefined,
    });

    expect(titles(buildLanes(stages, [request], NO_FILTERS))).toEqual([
      "",
      "",
      "",
    ]);
  });
});

describe("the filters", () => {
  const { backlog, stages } = makeBoard();
  const requests = [
    makeRequest("open", backlog, { assignee: theo }),
    makeRequest("secret", backlog, { isInternal: true }),
    makeRequest("new", backlog, { excerpt: "Dark mode", isApproved: false }),
  ];
  const shown = (filters: Partial<typeof NO_FILTERS>) =>
    titles(buildLanes(stages, requests, { ...NO_FILTERS, ...filters }))[0];

  it("tells apart what customers see, what they do not, and what waits", () => {
    expect(shown({ audience: "public" })).toBe("open");
    expect(shown({ audience: "team_only" })).toBe("secret");
    expect(shown({ audience: "waiting" })).toBe("new");
  });

  it("finds an owner, and what nobody owns", () => {
    expect(shown({ owner: "theo" })).toBe("open");
    expect(shown({ owner: NOBODY })).toBe("secret,new");
  });

  it("searches what the customer wrote as well as the title", () => {
    expect(shown({ search: "dark" })).toBe("new");
  });

  it("offers each owner once, by name", () => {
    expect(ownerOptions([...requests, ...requests])).toEqual([
      { label: "All owners", value: ALL },
      { label: "Theo Martin", value: "theo" },
      { label: "No owner", value: NOBODY },
    ]);
  });

  it("is not filtered by spaces", () => {
    expect(isFiltered({ ...NO_FILTERS, search: "  " })).toBe(false);
    expect(isFiltered({ ...NO_FILTERS, owner: "theo" })).toBe(true);
  });
});
