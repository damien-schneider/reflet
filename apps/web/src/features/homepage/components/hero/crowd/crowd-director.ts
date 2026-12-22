import {
  cueBodies,
  personAt,
  seatBodies,
  spreadNews,
} from "@/features/homepage/components/hero/crowd/crowd-cast";
import type {
  CrowdScene,
  CrowdStage,
} from "@/features/homepage/components/hero/crowd/crowd-choreography";
import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type {
  Body,
  Tick,
} from "@/features/homepage/components/hero/crowd/crowd-motion";
import {
  moveBody,
  settleBody,
} from "@/features/homepage/components/hero/crowd/crowd-motion";
import type {
  Box,
  Point,
} from "@/features/homepage/components/hero/crowd/crowd-zones";
import type { CrowdFrame } from "@/features/homepage/components/hero/crowd/paint/crowd-painter";
import {
  RIPPLE_REACH,
  ripplesAt,
  STILL_RIPPLES,
} from "@/features/homepage/components/hero/crowd/paint/crowd-ripples";

const MOOD_MS = 180;
const SETTLED_MOOD = 0.004;
/** Neutral shoulders step back while the people who asked light up. */
const QUIET_SHARE = 0.45;
const REGION_MARGIN = 36;
const NEVER = Number.NEGATIVE_INFINITY;

interface Seating {
  headRadius: number;
  people: readonly Person[];
}

interface RippleOptions {
  hasRipples: boolean;
  isStill: boolean;
}

export type CrowdDirector = ReturnType<typeof createDirector>;

/** Holds the crowd between two frames. Knows nothing about the page. */
export function createDirector() {
  let bodies: Body[] = [];
  let headRadius = 0;
  let stage: CrowdStage = { asker: { x: 0, y: 0 }, card: null, reserve: null };
  let shown: CrowdScene | null = null;
  let now = 0;
  let quiet = 1;
  let shippedAt = NEVER;

  /** The scene goes on around a card or an asker that moved. */
  function restage(nextStage: CrowdStage) {
    stage = nextStage;
    if (shown) {
      cueBodies(bodies, { now, previous: shown.moment, scene: shown, stage });
    }
  }

  return {
    /** Lets time pass and returns what to paint. */
    advance(tick: Tick, options: RippleOptions) {
      now = tick.now;
      const gap = quietGoal(shown) - quiet;
      quiet += gap * (1 - Math.exp(-tick.step / MOOD_MS));
      const wave = spreadNews(bodies, {
        age: now - shippedAt,
        step: tick.step,
      });
      let isMoving = Math.abs(gap) > SETTLED_MOOD || wave !== null;
      for (const body of bodies) {
        isMoving = moveBody(body, tick) || isMoving;
      }
      const frame: CrowdFrame = {
        asker: stage.asker,
        bodies,
        headRadius,
        quiet,
        region: rippleRegion(stage.asker),
        ripples: ripplesFor(now, options),
        wave,
      };
      return { frame, isMoving };
    },
    /** Tells everybody what happens from now on. */
    direct(scene: CrowdScene) {
      const previous = shown?.moment ?? null;
      shown = scene;
      cueBodies(bodies, { now, previous, scene, stage });
      if (scene.moment === "ship" && previous !== "ship") {
        shippedAt = now;
      }
    },
    personAt: (point: Point) => personAt(bodies, point),
    restage,
    /** Newcomers after a resize stand as if they had been here all along. */
    seat(seating: Seating, nextStage: CrowdStage) {
      const seated = new Set(bodies.map((body) => body.person.id));
      bodies = seatBodies(bodies, seating.people);
      headRadius = seating.headRadius;
      restage(nextStage);
      if (shown) {
        settleAll(bodies.filter((body) => !seated.has(body.person.id)));
      }
    },
    /** Skips to the end of the scene, for a page that stands still. */
    settle() {
      settleAll(bodies);
      quiet = quietGoal(shown);
      shippedAt = NEVER;
    },
  };
}

function quietGoal(scene: CrowdScene | null) {
  return scene?.moment === "ship" ? QUIET_SHARE : 1;
}

function settleAll(bodies: readonly Body[]) {
  for (const body of bodies) {
    settleBody(body);
  }
}

function ripplesFor(now: number, { hasRipples, isStill }: RippleOptions) {
  if (isStill) {
    return STILL_RIPPLES;
  }
  return hasRipples ? ripplesAt(now) : [];
}

/** All that changes while nobody moves. */
function rippleRegion(asker: Point): Box {
  const reach = RIPPLE_REACH + REGION_MARGIN;
  return {
    height: reach * 2,
    left: Math.floor(asker.x) - reach,
    top: Math.floor(asker.y) - reach,
    width: reach * 2,
  };
}
