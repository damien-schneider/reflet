import { describe, expect, it } from "vitest";
import {
  cueBodies,
  personAt,
  seatBodies,
  spreadNews,
} from "@/features/homepage/components/hero/crowd/crowd-cast";
import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";

const STAGE = { asker: { x: 0, y: 0 }, card: null, reserve: null };
const SCENE = { attention: 1, moment: "vote", recruits: [] } as const;

/** Somebody to the right of the asker. */
function person(id: number, distance: number): Person {
  return {
    bearing: Math.PI,
    distance,
    id,
    idle: 0,
    lean: 0,
    size: 1,
    tone: "mid",
    x: distance,
    y: 0,
  };
}

const PEOPLE = [person(1, 60), person(2, 100), person(3, 140)];

describe("seatBodies", () => {
  it("keeps the pose of whoever stays and drops whoever left", () => {
    const before = seatBodies([], PEOPLE);
    const turned = before.map((body) => ({
      ...body,
      pose: { ...body.pose, facing: 2 },
    }));
    const after = seatBodies(turned, [person(2, 90), person(4, 160)]);
    expect(after.map((body) => body.person.id)).toEqual([2, 4]);
    expect(after.map((body) => body.pose.facing)).toEqual([2, 0]);
    expect(after[0]?.person.x).toBe(90);
  });
});

describe("cueBodies", () => {
  it("makes people react to a new moment, one after the other", () => {
    const bodies = seatBodies([], PEOPLE);
    const scene = { ...SCENE, participants: 2 };
    cueBodies(bodies, { now: 1000, previous: "ask", scene, stage: STAGE });
    expect(bodies.map((body) => body.cue.next.isTakingPart)).toEqual([
      true,
      true,
      false,
    ]);
    expect(bodies.every((body) => body.isWaiting)).toBe(true);
    expect(bodies[0]?.wakeAt).toBe(1000);
    expect(bodies[1]?.wakeAt).toBeGreaterThan(1000);
  });

  it("only adjusts them while the moment lasts", () => {
    const bodies = seatBodies([], PEOPLE);
    const scene = { ...SCENE, participants: 2 };
    cueBodies(bodies, { now: 0, previous: "ask", scene, stage: STAGE });
    const delays = bodies.map((body) => body.cue.delay);
    cueBodies(bodies, {
      now: 5000,
      previous: "vote",
      scene: { ...scene, participants: 3 },
      stage: STAGE,
    });
    expect(bodies[2]?.cue.next.isTakingPart).toBe(true);
    expect(bodies.map((body) => body.cue.delay)).toEqual(delays);
    expect(bodies[2]?.wakeAt).toBe(0);
  });

  it("lets people who still wait look away while the card finds its size", () => {
    const bodies = seatBodies([], PEOPLE);
    const scene = { ...SCENE, moment: "ask", participants: 0 } as const;
    cueBodies(bodies, { now: 0, previous: "survey", scene, stage: STAGE });
    const [first] = bodies;
    if (!first) {
      throw new Error("Three people were seated");
    }
    first.isWaiting = false;
    const card = { height: 40, left: 400, top: 0, width: 40 };
    cueBodies(bodies, {
      now: 100,
      previous: "ask",
      scene,
      stage: { ...STAGE, card },
    });
    expect(bodies.map((body) => body.cue.until.facing)).toEqual([
      Math.PI,
      0,
      0,
    ]);
    expect(bodies.map((body) => body.cue.next.facing)).toEqual([
      Math.PI,
      Math.PI,
      Math.PI,
    ]);
  });
});

describe("spreadNews", () => {
  it("lets only the people it passes, and who asked, look up", () => {
    const bodies = seatBodies([], PEOPLE);
    for (const body of bodies) {
      body.pose.isTakingPart = body.person.id !== 2;
    }
    const age = 80;
    const wave = spreadNews(bodies, { age, step: age });
    expect(wave?.radius).toBeGreaterThan(140);
    expect(bodies.map((body) => body.pulse)).toEqual([1, 0, 1]);
  });

  it("is over after a while", () => {
    expect(spreadNews([], { age: 5000, step: 16 })).toBeNull();
    expect(
      spreadNews([], { age: Number.POSITIVE_INFINITY, step: 16 })
    ).toBeNull();
  });
});

describe("personAt", () => {
  it("finds the nearest person within reach", () => {
    const bodies = seatBodies([], PEOPLE);
    expect(personAt(bodies, { x: 104, y: 4 })).toBe(2);
    expect(personAt(bodies, { x: 120, y: 60 })).toBeNull();
  });

  it("skips whoever already takes part or hides under the card", () => {
    const [first, second, third] = seatBodies([], PEOPLE);
    if (!(first && second && third)) {
      throw new Error("Three people were seated");
    }
    first.cue = {
      ...first.cue,
      next: { ...first.cue.next, isTakingPart: true },
    };
    second.pose.presence = 0;
    const bodies = [first, second, third];
    expect(personAt(bodies, first.person)).toBeNull();
    expect(personAt(bodies, second.person)).toBeNull();
    expect(personAt(bodies, third.person)).toBe(3);
  });
});
