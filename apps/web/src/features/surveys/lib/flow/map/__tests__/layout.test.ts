import type { FlowQuestion, SurveyEnding } from "@reflet/survey-core";
import { describe, expect, it } from "vitest";
import { flowConnections } from "@/features/surveys/lib/flow/map/connections";
import { layoutSurveyFlow } from "@/features/surveys/lib/flow/map/layout";
import type { FlowPlace } from "@/features/surveys/lib/flow/map/places";
import {
  FLOW_LEVEL_GAP,
  FLOW_NODE_WIDTH,
  placeFlow,
} from "@/features/surveys/lib/flow/map/places";

const endings: SurveyEnding[] = [
  { id: "thanks", title: "Thanks" },
  { id: "promoters", title: "Thank you!" },
];

const question = (
  id: string,
  order: number,
  extra: Partial<FlowQuestion> = {}
): FlowQuestion => ({ _id: id, order, required: true, type: "text", ...extra });

const npsFlow: FlowQuestion[] = [
  question("score", 0, {
    logic: [
      {
        id: "low",
        operator: "less_than",
        target: { kind: "question", questionId: "why-low" },
        value: 7,
      },
      {
        id: "high",
        operator: "greater_than",
        target: { kind: "question", questionId: "love" },
        value: 8,
      },
    ],
    next: { kind: "question", questionId: "improve" },
    type: "nps",
  }),
  question("why-low", 1, { next: { endingId: "thanks", kind: "ending" } }),
  question("improve", 2, { next: { endingId: "thanks", kind: "ending" } }),
  question("love", 3, { next: { endingId: "promoters", kind: "ending" } }),
];

const SIZES = {
  improve: { height: 74 },
  love: { height: 134 },
  score: { height: 94 },
  "why-low": { height: 114 },
};

const overlaps = (a: FlowPlace, b: FlowPlace) =>
  Math.abs(a.x - b.x) < FLOW_NODE_WIDTH && a.y < b.bottom && b.y < a.bottom;

describe("layoutSurveyFlow", () => {
  it("never places two nodes on top of each other", () => {
    const places = placeFlow(layoutSurveyFlow(npsFlow, endings), SIZES);
    for (const [index, node] of places.entries()) {
      for (const other of places.slice(index + 1)) {
        expect(overlaps(node, other), `${node.id} overlaps ${other.id}`).toBe(
          false
        );
      }
    }
  });

  it("leaves the same gap under every level, however tall its cards are", () => {
    const places = placeFlow(layoutSurveyFlow(npsFlow, endings), SIZES);
    const levels = new Map(places.map((place) => [place.level, place]));
    const sorted = [...levels.values()].sort((a, b) => a.y - b.y);
    for (const [index, below] of sorted.slice(1).entries()) {
      expect(below.y - (sorted[index]?.bottom ?? 0)).toBe(FLOW_LEVEL_GAP);
    }
    // The tallest of the three branches decides.
    const shortest = places.find(({ id }) => id === "improve");
    expect(shortest?.bottom).toBe((shortest?.y ?? 0) + SIZES.love.height);
  });

  it("fans the branches of one question out side by side", () => {
    const layout = layoutSurveyFlow(npsFlow, endings);
    const laneOf = (id: string) => layout.find((node) => node.id === id)?.lane;
    const branchLanes = ["why-low", "improve", "love"].map(laneOf);
    expect(new Set(branchLanes).size).toBe(branchLanes.length);
    expect(laneOf("improve")).toBe(laneOf("score"));
  });

  it("is deterministic and ignores the order questions arrive in", () => {
    const first = layoutSurveyFlow(npsFlow, endings);
    expect(layoutSurveyFlow(npsFlow, endings)).toEqual(first);
    expect(layoutSurveyFlow([...npsFlow].reverse(), endings)).toEqual(first);
  });

  it("puts every ending below every question, and every link points down", () => {
    const layout = layoutSurveyFlow(npsFlow, endings);
    const levelOf = new Map(layout.map((node) => [node.id, node.level]));
    const questionLevels = layout
      .filter((node) => node.kind !== "ending")
      .map((node) => node.level);
    const endingLevels = layout
      .filter((node) => node.kind === "ending")
      .map((node) => node.level);
    expect(Math.min(...endingLevels)).toBeGreaterThan(
      Math.max(...questionLevels)
    );
    for (const connection of flowConnections(npsFlow, endings)) {
      expect(levelOf.get(connection.target)).toBeGreaterThan(
        levelOf.get(connection.source) ?? 0
      );
    }
  });

  it("lays out an empty survey as Start leading to the default ending", () => {
    const layout = layoutSurveyFlow([], undefined);
    expect(layout.map((node) => node.kind)).toEqual(["start", "ending"]);
    expect(flowConnections([], undefined)).toEqual([
      expect.objectContaining({ source: "start", target: "ending:default" }),
    ]);
  });

  it("does not draw jumps that point backward, as the runtime ignores them", () => {
    const backward = [
      question("a", 0),
      question("b", 1, { next: { kind: "question", questionId: "a" } }),
    ];
    const targetsOfB = flowConnections(backward, undefined)
      .filter((connection) => connection.source === "b")
      .map((connection) => connection.target);
    expect(targetsOfB).toEqual(["ending:default"]);
  });
});
