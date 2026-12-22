import { describe, expect, it } from "vitest";
import { seatCrowd } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import { isInside } from "@/features/homepage/components/hero/crowd/crowd-zones";

const HEADLINE = { height: 600, left: 160, top: 0, width: 1120 };
const ROOM = {
  asker: { x: 700, y: 772 },
  height: 1000,
  isFree: () => true,
  pitch: 32,
  width: 1440,
};

describe("seatCrowd", () => {
  it("fills the room with the density of the drawing", () => {
    const people = seatCrowd({
      ...ROOM,
      isFree: (point) => point.y > 145 && !isInside(HEADLINE, point),
    });
    expect(people.length).toBeGreaterThan(560);
    expect(people.length).toBeLessThan(760);
  });

  it("seats the same people every time", () => {
    expect(seatCrowd(ROOM)).toEqual(seatCrowd(ROOM));
  });

  it("keeps people around the asker when the window changes", () => {
    const before = new Map(
      seatCrowd(ROOM).map((person) => [person.id, person])
    );
    const after = seatCrowd({
      ...ROOM,
      asker: { x: 480, y: 600 },
      width: 1000,
    });
    const near = after.filter((person) => person.distance < 230);
    expect(near.length).toBeGreaterThan(80);
    for (const person of near) {
      expect(before.get(person.id)?.distance).toBeCloseTo(person.distance, 6);
      expect(before.get(person.id)?.tone).toBe(person.tone);
    }
  });

  it("mixes the three neutral tones like the drawing", () => {
    const people = seatCrowd(ROOM);
    const share = (tone: string) =>
      people.filter((person) => person.tone === tone).length / people.length;
    expect(share("light")).toBeCloseTo(0.41, 1);
    expect(share("mid")).toBeCloseTo(0.39, 1);
    expect(share("dark")).toBeCloseTo(0.2, 1);
  });

  it("points every bearing at the asker", () => {
    for (const person of seatCrowd(ROOM)) {
      expect(person.x + Math.cos(person.bearing) * person.distance).toBeCloseTo(
        ROOM.asker.x,
        6
      );
      expect(person.y + Math.sin(person.bearing) * person.distance).toBeCloseTo(
        ROOM.asker.y,
        6
      );
    }
  });
});
