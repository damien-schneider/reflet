import { seatCrowd } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type {
  Box,
  Point,
} from "@/features/homepage/components/hero/crowd/crowd-zones";
import { clearingDepth } from "@/features/homepage/components/hero/crowd/crowd-zones";
import type { CrowdInk } from "@/features/homepage/components/hero/crowd/paint/crowd-picture";
import {
  CROWD_INKS,
  drawCrowd,
  inkStyle,
} from "@/features/homepage/components/hero/crowd/paint/crowd-picture";
import { OG_SIZE } from "./og-theme";

const PITCH = 34;
const HEAD_RADIUS = 4.5;
const ASKER_AIR = 50;
const ROUGH_EDGE = 0.16;

interface OgCrowd {
  asker: Point;
  askerInk: CrowdInk;
  /** Where the words stand. The crowd keeps a rounded distance. */
  clearing: Box;
  told?: number;
}

/** The crowd of the homepage as an image source, looking at the asker. */
export function ogCrowd({ asker, askerInk, clearing, told }: OgCrowd) {
  const people = seatCrowd({
    ...OG_SIZE,
    asker,
    isFree: (point, roll) =>
      clearingDepth(clearing, point) > 1 + (roll - 0.5) * ROUGH_EDGE &&
      Math.hypot(point.x - asker.x, point.y - asker.y) > ASKER_AIR,
    pitch: PITCH,
  });
  const svg = drawCrowd({
    ...OG_SIZE,
    asker,
    askerInk,
    headRadius: HEAD_RADIUS,
    people,
    style: inkStyle(CROWD_INKS),
    told,
  });
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
