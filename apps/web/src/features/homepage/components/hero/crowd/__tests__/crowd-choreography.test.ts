import { describe, expect, it } from "vitest";
import type { CrowdScene } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import {
  castScene,
  JOIN_INTERVAL_MS,
  participantOrder,
} from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { seatCrowd } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import { isInside } from "@/features/homepage/components/hero/crowd/crowd-zones";

const ASKER = { x: 700, y: 772 };
const RESERVE = { height: 160, left: 722, top: 574, width: 348 };
const CARD = { height: 120, left: 722, top: 614, width: 340 };
const STAGE = { asker: ASKER, card: CARD, reserve: RESERVE };
const people = seatCrowd({
  asker: ASKER,
  height: 1000,
  isFree: (point) => Math.hypot(point.x - ASKER.x, point.y - ASKER.y) > 44,
  pitch: 32,
  width: 1440,
});

function sceneOf(scene: Partial<CrowdScene>): CrowdScene {
  return {
    attention: 1,
    moment: "vote",
    participants: 23,
    recruits: [],
    ...scene,
  };
}

function takingPart(cues: ReturnType<typeof castScene>) {
  return [...cues.values()].filter((cue) => cue.next.isTakingPart);
}

describe("castScene", () => {
  it("shows exactly as many people as the count on the card", () => {
    for (const participants of [23, 24, 31, 40]) {
      const cues = castScene({
        people,
        previous: "ask",
        scene: sceneOf({ participants }),
        stage: STAGE,
      });
      expect(takingPart(cues)).toHaveLength(participants);
    }
  });

  it("never hides somebody who agreed behind a card", () => {
    const ids = participantOrder(
      people,
      sceneOf({ participants: 60 }),
      RESERVE
    );
    for (const person of people.filter(({ id }) => ids.includes(id))) {
      expect(isInside(RESERVE, person)).toBe(false);
    }
  });

  it("lets people agree one by one, the nearest first", () => {
    const delays = takingPart(
      castScene({ people, previous: "ask", scene: sceneOf({}), stage: STAGE })
    )
      .map((cue) => cue.delay)
      .toSorted((one, other) => one - other);
    expect(delays).toEqual(
      Array.from({ length: 23 }, (_, index) => index * JOIN_INTERVAL_MS)
    );
  });

  it("adds the person the visitor picked, wherever they stand", () => {
    const far = people.reduce((one, other) =>
      other.distance > one.distance ? other : one
    );
    const cues = castScene({
      people,
      previous: "vote",
      scene: sceneOf({ participants: 24, recruits: [far.id] }),
      stage: STAGE,
    });
    expect(cues.get(far.id)?.next.isTakingPart).toBe(true);
    expect(cues.get(far.id)?.delay).toBe(0);
    expect(takingPart(cues)).toHaveLength(24);
  });

  it("turns only the people who can already hear the question", () => {
    const facingAsker = (attention: number) =>
      people.filter((person) => {
        const cue = castScene({
          people,
          previous: "ask",
          scene: sceneOf({ attention, moment: "ask" }),
          stage: STAGE,
        }).get(person.id);
        return cue?.next.facing === person.bearing + person.lean;
      }).length;
    expect(facingAsker(0)).toBe(0);
    expect(facingAsker(1)).toBe(people.length);
    const half = facingAsker(0.4);
    expect(half).toBeGreaterThan(20);
    expect(half).toBeLessThan(people.length);
  }, 20_000);

  it("clears the space under the card", () => {
    const cues = castScene({
      people,
      previous: null,
      scene: sceneOf({}),
      stage: STAGE,
    });
    for (const person of people) {
      if (isInside(CARD, person)) {
        expect(cues.get(person.id)?.next.presence).toBe(0);
      }
    }
  });
});
