import type { CrowdStage } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import { seatCrowd } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type {
  Box,
  Point,
} from "@/features/homepage/components/hero/crowd/crowd-zones";
import {
  centerOf,
  clearingDepth,
  isInside,
} from "@/features/homepage/components/hero/crowd/crowd-zones";

const WIDEST_DRAWING = 1440;
const PITCH = 32;
const PHONE_PITCH = 27;
const PHONE_WIDTH = 640;
/** Head radius of the drawing: 4.17px in a 32px cell. */
const HEAD_SHARE = 0.1303;
const ASKER_AIR = 44;
const DOCK_AIR = 14;
const FIRST_ROW_TOP = 66;
const ROUGH_TOP = 46;
const ROUGH_EDGE = 0.16;
/** Air beside the headline, as a share of the window, and its upper limit. */
const COPY_AIR_SHARE = 0.135;
const COPY_AIR_LIMIT = 195;
/** How far down towards the asker the clearing of the headline reaches. */
const COPY_REACH = 0.4;

export interface CrowdMeasure {
  asker: Point;
  card: Box | null;
  copy: Box;
  dock: Box | null;
  height: number;
  reserve: Box | null;
  width: number;
}

function boxWithin(room: HTMLElement, element: HTMLElement): Box {
  let left = 0;
  let top = 0;
  let current: Element | null = element;
  while (current instanceof HTMLElement && current !== room) {
    left += current.offsetLeft;
    top += current.offsetTop;
    current = current.offsetParent;
  }
  return {
    height: element.offsetHeight,
    left,
    top,
    width: element.offsetWidth,
  };
}

function readBox(room: HTMLElement, name: string) {
  const element = room.querySelector<HTMLElement>(`[data-crowd="${name}"]`);
  return element && element.offsetWidth + element.offsetHeight > 0
    ? boxWithin(room, element)
    : null;
}

/**
 * Reads where the page put its text. Offsets ignore transforms, so a card that
 * is still popping up already counts at its final place.
 */
export function measureRoom(room: HTMLElement): CrowdMeasure | null {
  const asker = readBox(room, "asker");
  const copy = readBox(room, "copy");
  if (!(asker && copy)) {
    return null;
  }
  return {
    asker: centerOf(asker),
    card: readBox(room, "card"),
    copy,
    dock: readBox(room, "dock"),
    height: room.offsetHeight,
    reserve: readBox(room, "reserve"),
    width: room.offsetWidth,
  };
}

export function stageOf(measure: CrowdMeasure): CrowdStage {
  return {
    asker: measure.asker,
    card: measure.card,
    reserve: measure.reserve,
  };
}

export function arrangeCrowd(measure: CrowdMeasure): {
  headRadius: number;
  people: Person[];
} {
  const { asker, copy, dock, height, width } = measure;
  const pitch =
    width < PHONE_WIDTH
      ? PHONE_PITCH
      : PITCH * Math.sqrt(Math.max(1, width / WIDEST_DRAWING));
  const air = Math.min(COPY_AIR_LIMIT, width * COPY_AIR_SHARE);
  const copyBottom = copy.top + copy.height;
  const reach = copyBottom + (asker.y - copyBottom) * COPY_REACH;
  const clearing: Box = {
    height: reach + reach,
    left: copy.left - air,
    top: -reach,
    width: copy.width + air * 2,
  };
  const people = seatCrowd({
    asker,
    height,
    isFree: (point, roll) =>
      point.y > FIRST_ROW_TOP + roll * ROUGH_TOP &&
      clearingDepth(clearing, point) > 1 + (roll - 0.5) * ROUGH_EDGE &&
      Math.hypot(point.x - asker.x, point.y - asker.y) > ASKER_AIR &&
      !(dock && isInside(dock, point, DOCK_AIR)),
    pitch,
    width,
  });
  return { headRadius: pitch * HEAD_SHARE, people };
}
