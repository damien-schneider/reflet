import type { FlowQuestion } from "@reflet/survey-core";
import { describe, expect, it } from "vitest";
import { flowConnections } from "@/features/surveys/lib/flow/map/connections";
import { layoutSurveyFlow } from "@/features/surveys/lib/flow/map/layout";
import type { FlowPlace } from "@/features/surveys/lib/flow/map/places";
import {
  FLOW_NODE_WIDTH,
  placeFlow,
} from "@/features/surveys/lib/flow/map/places";
import type { Point } from "@/features/surveys/lib/flow/map/routes";
import {
  roundedPath,
  routeConnections,
} from "@/features/surveys/lib/flow/map/routes";

const endings = [{ id: "thanks", title: "Thanks" }];

const question = (
  id: string,
  order: number,
  extra: Partial<FlowQuestion> = {}
): FlowQuestion => ({ _id: id, order, required: true, type: "text", ...extra });

const toEnding = (id: string) => ({
  id,
  operator: "skipped" as const,
  target: { endingId: "thanks", kind: "ending" } as const,
});

/** Everything goes straight down, and two answers leave early. */
const early: FlowQuestion[] = [
  question("one", 0, { logic: [toEnding("a"), toEnding("b")] }),
  question("two", 1),
  question("three", 2),
];

const SIZES = {
  one: { height: 114 },
  three: { height: 74 },
  two: { height: 94 },
};

const placed = (questions: readonly FlowQuestion[]) =>
  placeFlow(layoutSurveyFlow(questions, endings), SIZES);

const crosses = (node: FlowPlace, [from, to]: [Point, Point]) =>
  Math.max(from.x, to.x) > node.x &&
  Math.min(from.x, to.x) < node.x + FLOW_NODE_WIDTH &&
  Math.max(from.y, to.y) > node.y &&
  Math.min(from.y, to.y) < node.bottom;

describe("routeConnections", () => {
  it("leads every line around the cards", () => {
    const places = placed(early);
    const connections = flowConnections(early, endings);
    const routes = routeConnections(places, connections);

    expect(routes.size).toBe(connections.length);
    for (const [id, { bends }] of routes) {
      for (const [index, bend] of bends.slice(1).entries()) {
        const previous = bends[index];
        for (const node of places) {
          expect(
            previous && crosses(node, [previous, bend]),
            `${id} runs over ${node.id}`
          ).toBe(false);
        }
      }
    }
  });

  it("keeps the words of two branches with the same goal apart", () => {
    const routes = routeConnections(
      placed(early),
      flowConnections(early, endings)
    );
    const words = [...routes]
      .filter(([id]) => id.includes("rule"))
      .map(([, { label }]) => `${label.x},${label.y}`);
    expect(new Set(words).size).toBe(2);
  });

  it("goes straight down between neighbours", () => {
    const routes = routeConnections(
      placed([question("one", 0)]),
      flowConnections([question("one", 0)], endings)
    );
    for (const { bends } of routes.values()) {
      expect(new Set(bends.map(({ x }) => x)).size).toBe(1);
    }
  });
});

describe("roundedPath", () => {
  it("rounds the corners and leaves out points without a distance", () => {
    expect(
      roundedPath([
        { x: 0, y: 0 },
        { x: 0, y: 100 },
        { x: 0, y: 100 },
        { x: 100, y: 100 },
      ])
    ).toBe("M0 0L0 86Q0 100 14 100L100 100");
  });
});
