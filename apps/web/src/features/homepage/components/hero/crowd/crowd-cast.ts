import type {
  CrowdScene,
  CrowdStage,
  Cue,
  Moment,
} from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { castScene } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type { Body } from "@/features/homepage/components/hero/crowd/crowd-motion";
import {
  createBody,
  giveCue,
  nod,
} from "@/features/homepage/components/hero/crowd/crowd-motion";
import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";
import type { Ripple } from "@/features/homepage/components/hero/crowd/paint/crowd-ripples";
import { newsWaveAt } from "@/features/homepage/components/hero/crowd/paint/crowd-ripples";

const TOUCH_REACH = 18;

/** Whoever keeps their seat keeps their pose. */
export function seatBodies(
  bodies: readonly Body[],
  people: readonly Person[]
): Body[] {
  const seated = new Map(bodies.map((body) => [body.person.id, body]));
  return people.map((person) => {
    const body = seated.get(person.id);
    return body ? { ...body, person } : createBody(person);
  });
}

interface CueOptions {
  now: number;
  previous: Moment | null;
  scene: CrowdScene;
  stage: CrowdStage;
}

/** Where people look until their turn comes stays, whatever moves meanwhile. */
function adjustCue(body: Body, cue: Cue) {
  const { delay, until } = body.cue;
  const facing = body.isWaiting ? until.facing : cue.until.facing;
  body.cue = { ...cue, delay, until: { ...cue.until, facing } };
}

/** Within one moment people adjust, only a new moment makes them react again. */
export function cueBodies(
  bodies: readonly Body[],
  { now, previous, scene, stage }: CueOptions
) {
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
      adjustCue(body, cue);
    }
  }
}

/** The people the news reached during the last `step` look up. */
export function spreadNews(
  bodies: readonly Body[],
  { age, step }: { age: number; step: number }
): Ripple | null {
  const wave = newsWaveAt(age);
  const before = newsWaveAt(age - step);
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

/** Who stands at this point and could still join. */
export function personAt(bodies: readonly Body[], point: Point) {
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
