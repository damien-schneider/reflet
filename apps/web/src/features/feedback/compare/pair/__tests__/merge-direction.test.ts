import { describe, expect, it } from "vitest";
import {
  directionOf,
  fromQueue,
  queueIndex,
  stayReason,
} from "@/features/feedback/compare/pair/merge-direction";
import {
  audienceLine,
  followersLine,
  historyLine,
  votesLine,
} from "@/features/feedback/compare/pair/outcome-lines";
import {
  comparison,
  DARK,
  NIGHT,
  pair,
} from "@/features/feedback/testing/pairs";
import { visitor } from "@/features/feedback/testing/people";
import { card } from "@/features/feedback/testing/requests";

const PORTAL = { isPublic: true };

describe("which request stays", () => {
  it("is the one with that id, wherever it stands", () => {
    const keepsDark = { moves: NIGHT, stays: DARK };
    expect(directionOf(comparison(), DARK._id)).toEqual(keepsDark);
    expect(
      directionOf(comparison({ first: DARK, second: NIGHT }), DARK._id)
    ).toEqual(keepsDark);
    expect(directionOf(comparison(), NIGHT._id)).toEqual({
      moves: DARK,
      stays: NIGHT,
    });
  });

  it("comes with a reason", () => {
    expect(stayReason(comparison(), PORTAL)).toBe("More votes");
    const isOut = comparison({
      suggestion: { because: "public", stays: DARK._id },
    });
    expect(stayReason(isOut, PORTAL)).toBe("Everyone sees it");
    expect(stayReason(isOut, { isPublic: false })).toBe("Approved already");
  });
});

describe("the queue of pairs", () => {
  const other = card("export");
  const pairs = [pair("p1", [other, NIGHT]), pair("p2")];

  it("finds two requests in either order", () => {
    expect(queueIndex(pairs, "night", "dark")).toBe(1);
    expect(queueIndex(pairs, "dark", "night")).toBe(1);
    expect(queueIndex(pairs, "dark", "export")).toBe(-1);
  });

  it("opens as a comparison before the server answers", () => {
    expect(fromQueue(pair("p1"), true)).toEqual(comparison());
  });
});

describe("what merging does, in words", () => {
  it("counts whoever voted on both once", () => {
    expect(votesLine({ movingAgainst: 0, movingFor: 1, overlap: 1 })).toBe(
      "1 vote moves in. 1 person voted on both and counts once."
    );
    expect(votesLine({ movingAgainst: 0, movingFor: 0, overlap: 3 })).toBe(
      "3 people voted on both and count once."
    );
    expect(votesLine({ movingAgainst: 0, movingFor: 0, overlap: 0 })).toBe(
      "It has no votes to move."
    );
  });

  it("does not hide votes against", () => {
    expect(votesLine({ movingAgainst: 2, movingFor: 5, overlap: 0 })).toBe(
      "5 for and 2 against move in."
    );
  });

  it("says who can open the one that stays, unless everyone can", () => {
    expect(audienceLine(card("a"), PORTAL)).toBeNull();
    const waiting = card("a", { publication: "pending" });
    expect(audienceLine(waiting, PORTAL)).toBe(
      "It still waits for approval, so only your team can open it until then."
    );
    expect(audienceLine(waiting, { isPublic: false })).toBe(
      "It still waits for approval. Only your team can open it."
    );
    expect(audienceLine(card("a", { publication: "internal" }), PORTAL)).toBe(
      "It is for the team only, so nobody else who voted or follows can open it."
    );
  });

  it("counts the followers", () => {
    expect([0, 1, 4].map(followersLine)).toEqual([
      "It has no followers to move.",
      "1 more person follows it.",
      "4 more people follow it.",
    ]);
  });

  it("says that replies stay behind", () => {
    const none = { notesStaying: 0, repliesStaying: 0 };
    expect(historyLine(NIGHT, none)).toBe(
      "Eva’s request is listed in its history."
    );
    expect(historyLine(NIGHT, { ...none, repliesStaying: 2 })).toBe(
      "Eva’s request is listed in its history. Its 2 replies don’t move."
    );
    const oneNote = { ...none, notesStaying: 1 };
    expect(historyLine({ author: visitor() }, oneNote)).toBe(
      "The other request is listed in its history. Its 1 team note doesn’t move."
    );
    expect(historyLine(NIGHT, { ...oneNote, repliesStaying: 1 })).toBe(
      "Eva’s request is listed in its history. Its 1 reply and 1 team note don’t move."
    );
  });
});
