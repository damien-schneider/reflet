import { describe, expect, it } from "vitest";
import type {
  PlayAction,
  PlayState,
} from "@/features/homepage/components/hero/play/play-state";
import {
  FIRST_STATE,
  isAdvancing,
  play,
  sceneOf,
  surveyOf,
  votesOf,
} from "@/features/homepage/components/hero/play/play-state";

function after(...actions: PlayAction[]): PlayState {
  return actions.reduce(play, FIRST_STATE);
}

describe("play", () => {
  it("loops through the four moments until somebody touches it", () => {
    const once = after({ type: "advance" });
    expect(once.moment).toBe("vote");
    const around = after(
      { type: "advance" },
      { type: "advance" },
      { type: "advance" },
      { type: "advance" }
    );
    expect(around.moment).toBe("ask");
    expect(isAdvancing(around)).toBe(true);
    expect(isAdvancing(after({ moment: "ship", type: "select" }))).toBe(false);
  });

  it("shows one person per vote, the asker included", () => {
    for (const state of [
      after({ moment: "vote", type: "select" }),
      after({ type: "recruit" }, { type: "recruit" }),
      after({ isVoted: true, type: "vote" }),
      after({ person: 12, type: "pick" }),
    ]) {
      expect(sceneOf(state).participants + 1).toBe(votesOf(state));
    }
    expect(votesOf(after({ person: 12, type: "pick" }))).toBe(25);
  });

  it("takes a vote back", () => {
    const state = after(
      { isVoted: true, type: "vote" },
      { isVoted: false, type: "vote" }
    );
    expect(votesOf(state)).toBe(24);
  });

  it("turns more of the room the more the visitor writes", () => {
    const listening = (draft: string) =>
      sceneOf(after({ draft, type: "write" })).attention;
    expect(listening("")).toBe(0);
    expect(listening("Dark mode")).toBeGreaterThan(0.2);
    expect(listening("Dark mode for the whole dashboard")).toBe(1);
  });

  it("plays the visitor's own question to the end, once", () => {
    const asked = after(
      { type: "recruit" },
      { draft: "  Dark mode? ", type: "write" },
      { type: "ask" }
    );
    expect(asked).toMatchObject({
      moment: "ask",
      ownQuestion: "Dark mode?",
      pace: "story",
    });
    expect(votesOf(asked)).toBe(24);
    const end = [1, 2, 3].reduce(
      (state) => play(state, { type: "advance" }),
      asked
    );
    expect(end).toMatchObject({ moment: "survey", pace: "manual" });
  });

  it("ignores an empty question", () => {
    const state = after({ draft: "   ", type: "write" }, { type: "ask" });
    expect(state.ownQuestion).toBeNull();
    expect(state.draft).toBeNull();
  });

  it("stays paused while the visitor plays", () => {
    const state = after(
      { type: "togglePause" },
      { moment: "vote", type: "select" },
      { type: "recruit" }
    );
    expect(state.pace).toBe("paused");
    expect(play(state, { type: "togglePause" }).pace).toBe("auto");
  });

  it("counts the visitor's rating in the average", () => {
    expect(surveyOf(FIRST_STATE)).toEqual({ answers: 31, average: 4.6 });
    const rated = surveyOf(after({ rating: 1, type: "rate" }));
    expect(rated.answers).toBe(32);
    expect(rated.average).toBeCloseTo((4.6 * 31 + 1) / 32, 6);
  });
});
