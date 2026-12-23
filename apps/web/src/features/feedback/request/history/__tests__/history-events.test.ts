import { describe, expect, it } from "vitest";
import { historyEvents } from "@/features/feedback/request/history/history-events";
import { visitor } from "@/features/feedback/testing/people";
import { DAY, detail, NOW, stage } from "@/features/feedback/testing/requests";

const MAYA = { id: "user-me", image: null, name: "Maya Chen" };

const textsOf = (change: Parameters<typeof detail>[0]) =>
  historyEvents(detail(change)).map(({ text }) => text);

describe("the history of a request", () => {
  it("starts with who asked", () => {
    expect(textsOf({})).toEqual(["Asked by Ada Okafor"]);
    expect(textsOf({ author: visitor() })).toEqual(["Asked by a visitor"]);
    expect(textsOf({ addedBy: MAYA })).toEqual([
      "Maya Chen added it for Ada Okafor",
    ]);
  });

  it("tells what happened since, the latest first", () => {
    expect(
      textsOf({
        claim: {
          claimedAt: NOW - 3000,
          claimedBy: "claude",
          expiresAt: NOW + DAY,
          pullRequest: null,
        },
        createdAt: NOW - 9 * DAY,
        decisionAuthor: MAYA,
        decisionUpdatedAt: NOW - 5 * DAY,
        organizationStatus: { ...stage("planned", "Planned") },
        stageSince: NOW - 6 * DAY,
      })
    ).toEqual([
      "claude started working on it",
      "Maya Chen wrote down the decision",
      "Moved to Planned",
      "Asked by Ada Okafor",
    ]);
  });

  it("does not call the first stage a move", () => {
    expect(textsOf({ createdAt: NOW, stageSince: NOW })).toEqual([
      "Asked by Ada Okafor",
    ]);
  });
});
