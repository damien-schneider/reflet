import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";

export type NeutralTone = "dark" | "light" | "mid";

export interface Person {
  /** Direction of the asker, in radians. */
  bearing: number;
  distance: number;
  /** Stable for a seat, whatever the size of the window. */
  id: number;
  /** Where they look when nobody asks anything. */
  idle: number;
  /** Nobody stands perfectly straight. */
  lean: number;
  size: number;
  tone: NeutralTone;
  x: number;
  y: number;
}

const ROW_RATIO = Math.sqrt(3) / 2;
const SEED = 3.02;
const DENSITY = 0.86;
/** Share of a cell somebody may drift away from its middle. */
const DRIFT = 0.17;
const LEAN = (11 * Math.PI) / 180;
const SIZE_SPREAD = 0.09;
const LIGHT_SHARE = 0.41;
const LIGHT_AND_MID_SHARE = 0.8;
const SEATS_PER_ROW = 1024;
/** Somebody standing on the edge still shows half of themselves. */
const OVERSCAN = 14;

/** The same seat always gives the same number, so a resize keeps its people. */
function chance(column: number, row: number, salt: number) {
  const wave =
    Math.sin(column * 127.1 + row * 311.7 + salt * 74.7 + SEED) * 43_758.5453;
  return wave - Math.floor(wave);
}

function toneFor(share: number): NeutralTone {
  if (share < LIGHT_SHARE) {
    return "light";
  }
  return share < LIGHT_AND_MID_SHARE ? "mid" : "dark";
}

interface CrowdRoom {
  asker: Point;
  height: number;
  /** `roll` is this seat's own chance, to break up the edge of a clearing. */
  isFree: (point: Point, roll: number) => boolean;
  /** Distance between two neighbours. */
  pitch: number;
  width: number;
}

function isInWindow({ height, width }: CrowdRoom, { x, y }: Point) {
  return (
    x > -OVERSCAN &&
    x < width + OVERSCAN &&
    y > -OVERSCAN &&
    y < height + OVERSCAN
  );
}

function seatPerson(room: CrowdRoom, column: number, row: number) {
  const roll = (salt: number) => chance(column, row, salt);
  if (roll(1) > DENSITY) {
    return null;
  }
  const shift = Math.abs(row) % 2 === 1 ? 0.5 : 0;
  const spread = room.pitch * DRIFT * 2;
  const x =
    room.asker.x + (column + shift) * room.pitch + (roll(2) - 0.5) * spread;
  const y =
    room.asker.y + row * room.pitch * ROW_RATIO + (roll(3) - 0.5) * spread;
  if (!(isInWindow(room, { x, y }) && room.isFree({ x, y }, roll(4)))) {
    return null;
  }
  const person: Person = {
    bearing: Math.atan2(room.asker.y - y, room.asker.x - x),
    distance: Math.hypot(room.asker.x - x, room.asker.y - y),
    id: (row + SEATS_PER_ROW / 2) * SEATS_PER_ROW + column + SEATS_PER_ROW / 2,
    idle: roll(5) * Math.PI * 2,
    lean: (roll(6) - 0.5) * 2 * LEAN,
    size: 1 + (roll(7) - 0.5) * 2 * SIZE_SPREAD,
    tone: toneFor(roll(8)),
    x,
    y,
  };
  return person;
}

/** Seats the crowd on a loose hexagonal lattice around the asker. */
export function seatCrowd(room: CrowdRoom): Person[] {
  const rowHeight = room.pitch * ROW_RATIO;
  const firstRow = -Math.ceil(room.asker.y / rowHeight) - 1;
  const lastRow = Math.ceil((room.height - room.asker.y) / rowHeight) + 1;
  const firstColumn = -Math.ceil(room.asker.x / room.pitch) - 1;
  const lastColumn = Math.ceil((room.width - room.asker.x) / room.pitch) + 1;
  const people: Person[] = [];
  for (let row = firstRow; row <= lastRow; row += 1) {
    for (let column = firstColumn; column <= lastColumn; column += 1) {
      const person = seatPerson(room, column, row);
      if (person) {
        people.push(person);
      }
    }
  }
  return people;
}
