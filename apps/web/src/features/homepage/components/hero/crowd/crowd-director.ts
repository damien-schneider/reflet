import type {
  CrowdScene,
  CrowdStage,
  Moment,
} from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { castScene } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type { Body } from "@/features/homepage/components/hero/crowd/crowd-motion";
import {
  createBody,
  giveCue,
  moveBody,
  nod,
  settleBody,
} from "@/features/homepage/components/hero/crowd/crowd-motion";
import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";
import type { CrowdFrame } from "@/features/homepage/components/hero/crowd/paint/crowd-painter";
import {
  newsWaveAt,
  RIPPLE_REACH,
  ripplesAt,
  STILL_RIPPLES,
} from "@/features/homepage/components/hero/crowd/paint/crowd-ripples";

const MOOD_MS = 180;
const SETTLED_MOOD = 0.004;
/** Neutral shoulders step back while the people who asked light up. */
const QUIET_SHARE = 0.45;
const TOUCH_REACH = 18;
const REGION_MARGIN = 36;

interface Tick {
  now: number;
  pointer: Point | null;
  step: number;
}

/** Holds the crowd between two frames. Knows nothing about the page. */
export function createDirector() {
  let bodies: Body[] = [];
  let stage: CrowdStage = { asker: { x: 0, y: 0 }, card: null, reserve: null };
  let shown: CrowdScene | null = null;
  let previous: Moment | null = null;
  let quiet = 1;
  let shippedAt = Number.NEGATIVE_INFINITY;

  function quietGoal() {
    return shown?.moment === "ship" ? QUIET_SHARE : 1;
  }

  function giveCues(scene: CrowdScene, now: number) {
    const cues = castScene({
      people: bodies.map((body) => body.person),
      previous,
      scene,
      stage,
    });
    const isNewMoment = previous !== scene.moment;
    for (const body of bodies) {
      const cue = cues.get(body.person.id);
      if (!cue) {
        continue;
      }
      if (isNewMoment) {
        giveCue(body, cue, now);
      } else {
        body.cue = { ...cue, delay: body.cue.delay };
      }
    }
  }

  function seat(people: readonly Person[], nextStage: CrowdStage) {
    const seated = new Map(bodies.map((body) => [body.person.id, body]));
    stage = nextStage;
    bodies = people.map((person) => {
      const body = seated.get(person.id);
      return body ? { ...body, person } : createBody(person);
    });
    if (shown) {
      giveCues(shown, 0);
      for (const body of bodies) {
        if (!seated.has(body.person.id)) {
          settleBody(body);
        }
      }
    }
  }

  function direct(scene: CrowdScene, nextStage: CrowdStage, now: number) {
    stage = nextStage;
    const isNewMoment = previous !== scene.moment;
    shown = scene;
    giveCues(scene, now);
    previous = scene.moment;
    if (isNewMoment && scene.moment === "ship") {
      shippedAt = now;
    }
  }

  function settle() {
    for (const body of bodies) {
      settleBody(body);
    }
    quiet = quietGoal();
    shippedAt = Number.NEGATIVE_INFINITY;
  }

  /** The people the news just reached look up. */
  function spreadNews({ now, step }: Tick) {
    const wave = newsWaveAt(now - shippedAt);
    const before = newsWaveAt(now - step - shippedAt);
    if (!(wave && before)) {
      return wave;
    }
    for (const body of bodies) {
      const { distance } = body.person;
      if (
        body.pose.isTakingPart &&
        distance > before.radius &&
        distance <= wave.radius
      ) {
        nod(body);
      }
    }
    return wave;
  }

  function setMood(step: number) {
    const gap = quietGoal() - quiet;
    quiet += gap * (1 - Math.exp(-step / MOOD_MS));
    return Math.abs(gap) > SETTLED_MOOD;
  }

  /** Lets time pass and returns what to paint. */
  function advance(
    tick: Tick,
    { hasRipples, isStill }: { hasRipples: boolean; isStill: boolean }
  ) {
    let isMoving = setMood(tick.step);
    const wave = spreadNews(tick);
    for (const body of bodies) {
      isMoving = moveBody(body, tick) || isMoving;
    }
    const reach = RIPPLE_REACH + REGION_MARGIN;
    const frame: Omit<CrowdFrame, "headRadius"> = {
      asker: stage.asker,
      bodies,
      quiet,
      region: {
        height: reach * 2,
        left: Math.floor(stage.asker.x) - reach,
        top: Math.floor(stage.asker.y) - reach,
        width: reach * 2,
      },
      ripples: rippleSet(tick.now, { hasRipples, isStill }),
      wave,
    };
    return { frame, isMoving: isMoving || wave !== null };
  }

  function personAt(point: Point) {
    let nearest: Body | null = null;
    let reach = TOUCH_REACH;
    for (const body of bodies) {
      const distance = Math.hypot(
        point.x - body.person.x,
        point.y - body.person.y
      );
      if (distance < reach && body.pose.presence > 0.5) {
        nearest = body;
        reach = distance;
      }
    }
    return nearest?.cue.next.isTakingPart ? null : (nearest?.person.id ?? null);
  }

  return { advance, direct, personAt, seat, settle };
}

function rippleSet(
  now: number,
  { hasRipples, isStill }: { hasRipples: boolean; isStill: boolean }
) {
  if (isStill) {
    return STILL_RIPPLES;
  }
  return hasRipples ? ripplesAt(now) : [];
}
