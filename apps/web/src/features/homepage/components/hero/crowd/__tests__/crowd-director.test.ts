import { describe, expect, it } from "vitest";
import type { Moment } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { createDirector } from "@/features/homepage/components/hero/crowd/crowd-director";
import { seatCrowd } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import { STILL_RIPPLES } from "@/features/homepage/components/hero/crowd/paint/crowd-ripples";

const FRAME_MS = 16;
const ASKER = { x: 400, y: 300 };
const STAGE = { asker: ASKER, card: null, reserve: null };
const RUNNING = { hasRipples: true, isStill: false };

function seating(width: number) {
  const people = seatCrowd({
    asker: ASKER,
    height: 600,
    isFree: (point) => Math.hypot(point.x - ASKER.x, point.y - ASKER.y) > 44,
    pitch: 32,
    width,
  });
  return { headRadius: 4, people };
}

const sceneOf = (moment: Moment) => ({
  attention: 1,
  moment,
  participants: 12,
  recruits: [],
});

function stageDirector() {
  const director = createDirector();
  let now = 0;
  director.seat(seating(800), STAGE);
  const wait = (ms: number) => {
    let last = director.advance({ now, pointer: null, step: 0 }, RUNNING);
    for (const end = now + ms; now < end; ) {
      now += FRAME_MS;
      last = director.advance({ now, pointer: null, step: FRAME_MS }, RUNNING);
    }
    return last;
  };
  return { director, wait };
}

const takingPart = ({
  frame,
}: ReturnType<ReturnType<typeof stageDirector>["wait"]>) =>
  frame.bodies.filter((body) => body.pose.isTakingPart).length;

describe("createDirector", () => {
  it("brings people in one by one, then stands still", () => {
    const { director, wait } = stageDirector();
    director.direct(sceneOf("vote"));
    const early = wait(200);
    expect(takingPart(early)).toBeGreaterThan(0);
    expect(takingPart(early)).toBeLessThan(12);
    expect(early.isMoving).toBe(true);
    const late = wait(4000);
    expect(takingPart(late)).toBe(12);
    expect(late.isMoving).toBe(false);
  });

  it("sends the news once per release, and quiets the others meanwhile", () => {
    const { director, wait } = stageDirector();
    director.direct(sceneOf("ship"));
    expect(wait(100).frame.wave).not.toBeNull();
    expect(wait(4000).frame.wave).toBeNull();
    director.direct({ ...sceneOf("ship"), participants: 13 });
    const { frame } = wait(100);
    expect(frame.wave).toBeNull();
    expect(frame.quiet).toBeLessThan(0.5);
  });

  it("goes on with the scene around a card that moved", () => {
    const { director, wait } = stageDirector();
    director.direct(sceneOf("vote"));
    wait(4000);
    const card = { height: 80, left: 480, top: 260, width: 160 };
    director.restage({ ...STAGE, card });
    const { frame } = wait(1000);
    expect(frame.bodies.some((body) => body.pose.presence < 0.02)).toBe(true);
    expect(takingPart(wait(0))).toBe(12);
  });

  it("seats newcomers as if they had been here all along", () => {
    const { director, wait } = stageDirector();
    director.direct(sceneOf("ask"));
    wait(4000);
    const before = wait(0).frame.bodies.length;
    director.seat(seating(1000), STAGE);
    const { frame, isMoving } = wait(FRAME_MS);
    expect(frame.bodies.length).toBeGreaterThan(before);
    expect(isMoving).toBe(false);
  });

  it("skips to the end for a page that stands still", () => {
    const { director } = stageDirector();
    director.direct(sceneOf("ship"));
    director.settle();
    const { frame, isMoving } = director.advance(
      { now: 0, pointer: null, step: 0 },
      { hasRipples: true, isStill: true }
    );
    expect(isMoving).toBe(false);
    expect(frame.wave).toBeNull();
    expect(frame.ripples).toBe(STILL_RIPPLES);
    expect(frame.bodies.filter((body) => body.pose.isTakingPart)).toHaveLength(
      12
    );
  });
});
