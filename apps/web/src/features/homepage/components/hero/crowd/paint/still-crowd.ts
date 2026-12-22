import { seatCrowd } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import { clearingDepth } from "@/features/homepage/components/hero/crowd/crowd-zones";
import {
  CROWD_INKS,
  drawCrowd,
  inkStyle,
} from "@/features/homepage/components/hero/crowd/paint/crowd-picture";

/** `play-stage.tsx` puts this point of the file on the asker of the page. */
export const STILL_CROWD = {
  asker: { x: 800, y: 700 },
  height: 920,
  src: "/api/og/crowd",
  width: 1600,
} as const;

const HEAD_RADIUS = 4.17;
const PITCH = 32;
const ASKER_AIR = 44;
/** Where the headline and the card of the first scene stand. */
const CLEARING = { height: 1100, left: 285, top: -550, width: 1030 };
const CARD = { bottom: 676, left: 808, right: 1184, top: 560 };

/**
 * The crowd of the first scene, for visitors without JavaScript. Always light:
 * the theme is set by a script too.
 */
export function drawStillCrowd() {
  const { asker, height, width } = STILL_CROWD;
  const people = seatCrowd({
    asker,
    height,
    isFree: (point, roll) =>
      clearingDepth(CLEARING, point) > 1 + (roll - 0.5) * 0.16 &&
      Math.hypot(point.x - asker.x, point.y - asker.y) > ASKER_AIR &&
      !(
        point.x > CARD.left &&
        point.x < CARD.right &&
        point.y > CARD.top &&
        point.y < CARD.bottom
      ),
    pitch: PITCH,
    width,
  });
  return drawCrowd({
    asker,
    headRadius: HEAD_RADIUS,
    height,
    people,
    style: inkStyle(CROWD_INKS),
    width,
  });
}
