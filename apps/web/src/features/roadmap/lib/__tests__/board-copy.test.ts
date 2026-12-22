import { describe, expect, it } from "vitest";
import type { RoadmapSummary } from "@/features/roadmap/lib/board-copy";
import {
  addressOf,
  moveEffect,
  moveMessage,
  publicShare,
  rangeText,
  roadmapSentence,
} from "@/features/roadmap/lib/board-copy";
import {
  makeBoard,
  makeRequest,
} from "@/features/roadmap/lib/testing/board-fixtures";

const summary: RoadmapSummary = {
  awaitingDecision: 0,
  isPartial: false,
  isPublic: true,
  next: null,
  onBoard: 10,
  publicCount: 9,
  publicUrl: "https://www.reflet.app/acme/roadmap",
};

describe("roadmapSentence", () => {
  it("says only the count when there is no news", () => {
    expect(roadmapSentence(summary)).toBe("10 requests on the board.");
    expect(roadmapSentence({ ...summary, onBoard: 1 })).toBe(
      "1 request on the board."
    );
  });

  it("says what waits for a decision", () => {
    expect(roadmapSentence({ ...summary, awaitingDecision: 1 })).toBe(
      "10 requests on the board. 1 request still waits for a decision."
    );
  });

  it("invites to start on an empty board", () => {
    expect(roadmapSentence({ ...summary, onBoard: 0 })).toContain(
      "Nothing on the board yet."
    );
  });

  it("does not give a round number as exact", () => {
    expect(
      roadmapSentence({ ...summary, isPartial: true, onBoard: 5000 })
    ).toBe("More than 5,000 requests on the board.");
  });
});

it("says how much of the board customers see", () => {
  expect(publicShare(summary)).toBe("9 of 10 requests shown");
  expect(addressOf("https://www.reflet.app/acme/roadmap")).toBe(
    "reflet.app/acme/roadmap"
  );
});

describe("what a move says", () => {
  const { backlog, done } = makeBoard();
  const linked = makeRequest("x", backlog, { githubIssueId: "12" });

  it("names who hears, and says nothing when nobody does", () => {
    expect(moveMessage(done, { name: "Sofia Klein" })).toBe(
      "Moved to Shipped. Sofia Klein gets a notification."
    );
    expect(moveMessage(done, null)).toBe("Moved to Shipped.");
  });

  it("warns that a finished stage closes the linked issue", () => {
    expect(moveEffect(linked, done)).toBe("Closes the linked GitHub issue");
    expect(moveEffect(linked, backlog)).toBe("");
    expect(moveEffect(makeRequest("y", backlog), done)).toBe(
      "Counts as shipped"
    );
  });
});

it("says which stages are on screen", () => {
  expect(rangeText({ count: 9, first: 0, last: 3 })).toBe("1–4 of 9 stages");
  expect(rangeText({ count: 9, first: 2, last: 2 })).toBe("3 of 9 stages");
  expect(rangeText({ count: 9, first: -1, last: -1 })).toBe("9 stages");
});
