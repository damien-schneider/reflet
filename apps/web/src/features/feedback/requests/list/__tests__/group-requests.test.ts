import { describe, expect, it } from "vitest";
import {
  groupOf,
  groupRequests,
} from "@/features/feedback/requests/list/group-requests";
import { DAY, NOW, row, stage } from "@/features/feedback/testing/requests";
import type { RequestRow } from "@/features/feedback/workspace/types";

const inStage = (
  semanticStatus: RequestRow["status"],
  change: Partial<RequestRow> = {}
): Partial<RequestRow> => ({
  isWaiting: false,
  organizationStatus: stage(semanticStatus, semanticStatus),
  status: semanticStatus,
  ...change,
});

const titlesIn = (
  requests: RequestRow[],
  options: Parameters<typeof groupRequests>[1]
) =>
  Object.fromEntries(
    groupRequests(requests, options)
      .filter((group) => group.requests.length > 0)
      .map((group) => [group.label, group.requests.map(({ title }) => title)])
  );

describe("the group of a request", () => {
  it("is where the team left it", () => {
    expect(groupOf(row("a"))).toBe("waiting");
    expect(groupOf(row("a", { isWaiting: false }))).toBe("answered");
    expect(groupOf(row("a", inStage("under_review")))).toBe("answered");
    expect(groupOf(row("a", inStage("planned")))).toBe("decided");
    expect(groupOf(row("a", inStage("in_progress")))).toBe("decided");
    expect(groupOf(row("a", inStage("completed")))).toBe("shipped");
    expect(groupOf(row("a", inStage("closed")))).toBe("closed");
  });

  it("is done once it shipped, even when nobody ever answered", () => {
    expect(groupOf(row("a", inStage("completed", { isWaiting: true })))).toBe(
      "shipped"
    );
  });
});

describe("the order in a group", () => {
  const requests = [
    row("a", { createdAt: NOW - DAY, title: "Young", voteCount: 9 }),
    row("b", { createdAt: NOW - 9 * DAY, title: "Old", voteCount: 1 }),
    row("c", { createdAt: NOW, isPinned: true, title: "Pinned", voteCount: 0 }),
  ];

  it("puts whoever waited longest first until somebody chooses another", () => {
    expect(titlesIn(requests, { sort: "waiting" })).toEqual({
      "Waiting for a first answer": ["Pinned", "Old", "Young"],
    });
    expect(titlesIn(requests, { sort: "votes" })).toEqual({
      "Waiting for a first answer": ["Pinned", "Young", "Old"],
    });
    expect(titlesIn(requests, { sort: "newest" })).toEqual({
      "Waiting for a first answer": ["Pinned", "Young", "Old"],
    });
  });

  it("puts the most wanted first everywhere else", () => {
    const answered = requests.map((request) => ({
      ...request,
      isPinned: false,
      isWaiting: false,
    }));
    expect(titlesIn(answered, { sort: "waiting" })).toEqual({
      "Not planned yet": ["Young", "Old", "Pinned"],
    });
  });

  it("sorts by replies, then by age", () => {
    const talked = [
      row("a", { commentCount: 2, createdAt: NOW - DAY, title: "Two" }),
      row("b", { commentCount: 5, title: "Five" }),
      row("c", { commentCount: 2, createdAt: NOW, title: "Two, newer" }),
    ];
    expect(titlesIn(talked, { sort: "comments" })).toEqual({
      "Waiting for a first answer": ["Five", "Two, newer", "Two"],
    });
  });
});

describe("a row that was just moved", () => {
  it("stays where it was while it is held", () => {
    const moved = row("a", inStage("planned", { title: "Moved" }));
    expect(
      titlesIn([moved], {
        held: new Map([[moved._id, "waiting" as const]]),
        sort: "votes",
      })
    ).toEqual({ "Waiting for a first answer": ["Moved"] });
  });
});
